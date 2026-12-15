import express, { NextFunction, Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { DEFAULT_PROCTOR_STATE } from './src/data/defaultState';
import { APP_BUILD_DATE, APP_NAME, APP_RELEASE_NOTES, APP_VERSION } from './src/utils/appVersion';
import type { ProctorState } from './src/types/sicbt';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'sicbt-store.json');
const ACCOUNTS_PATH = path.join(DATA_DIR, 'proctor-accounts.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface ProctorTokenPayload {
  role: 'proctor';
  username: string;
  exp: number;
}

interface ProctorAccount {
  username: string;
  displayName: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readAccounts(): ProctorAccount[] {
  ensureDataDir();
  if (!fs.existsSync(ACCOUNTS_PATH)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(ACCOUNTS_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProctorAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: ProctorAccount[]) {
  ensureDataDir();
  fs.writeFileSync(ACCOUNTS_PATH, JSON.stringify(accounts, null, 2), 'utf-8');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function readStore(): ProctorState {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_PROCTOR_STATE, null, 2), 'utf-8');
    return structuredClone(DEFAULT_PROCTOR_STATE);
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as ProctorState;
    const sanitizedSchedules = Array.isArray(parsed.examSchedules)
      ? parsed.examSchedules.map((ex) => ({
          id: ex.id,
          hariTanggal: ex.hariTanggal,
          mataPelajaran: ex.mataPelajaran,
          waktuAwal: ex.waktuAwal,
          waktuAkhir: ex.waktuAkhir,
          status: ex.status,
          tokenSoal: ex.tokenSoal,
          tokenIntervalMinutes: Number((ex as { tokenIntervalMinutes?: number }).tokenIntervalMinutes) || 15,
          tokenReleasedAt:
            (ex as { tokenReleasedAt?: string }).tokenReleasedAt || new Date().toISOString(),
          sesi: ex.sesi,
        }))
      : structuredClone(DEFAULT_PROCTOR_STATE.examSchedules);

    return {
      ...DEFAULT_PROCTOR_STATE,
      ...parsed,
      examSchedules: sanitizedSchedules,
      school: { ...DEFAULT_PROCTOR_STATE.school, ...(parsed.school || {}) },
      bankConfig: { ...DEFAULT_PROCTOR_STATE.bankConfig, ...(parsed.bankConfig || {}) },
      spreadsheet: { ...DEFAULT_PROCTOR_STATE.spreadsheet, ...(parsed.spreadsheet || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_PROCTOR_STATE);
  }
}

function writeStore(state: ProctorState): ProctorState {
  ensureDataDir();
  const nextState: ProctorState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(STORE_PATH, JSON.stringify(nextState, null, 2), 'utf-8');
  return nextState;
}

function isValidAppsScriptUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' || parsed.hostname.endsWith('.googleusercontent.com'))
    );
  } catch {
    return false;
  }
}

function signProctorToken(payload: ProctorTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyProctorToken(token: string): ProctorTokenPayload | null {
  try {
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig, 'utf-8');
    const b = Buffer.from(expectedSig, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as ProctorTokenPayload;
    if (parsed.role !== 'proctor' || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireProctorAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const payload = token ? verifyProctorToken(token) : null;
  if (!payload) {
    return res.status(401).json({
      ok: false,
      message: 'Akses ditolak. Silakan login sebagai Proktor terlebih dahulu.',
    });
  }
  return next();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));

  // Public app version & release notes endpoint for update checks
  app.get('/api/app/version', (_req, res) => {
    let pkgVersion = APP_VERSION;
    try {
      const pkgRaw = fs.readFileSync(path.join(__dirname, 'package.json'), 'utf-8');
      const parsedPkg = JSON.parse(pkgRaw) as { version?: string };
      if (parsedPkg.version && parsedPkg.version !== '0.0.0') {
        pkgVersion = parsedPkg.version;
      }
    } catch {
      // Fallback to compiled APP_VERSION
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      ok: true,
      appName: APP_NAME,
      version: pkgVersion,
      buildDate: APP_BUILD_DATE,
      channel: 'stable',
      releaseNotes: APP_RELEASE_NOTES,
    });
  });

  // Public school branding (including saved logo from Setting Sekolah) for proctor login screen
  app.get('/api/school/public', (_req, res) => {
    const state = readStore();
    const activeExam =
      state.examSchedules.find((e) => e.id === state.activeExamId) ||
      state.examSchedules.find((e) => e.status === 'Aktif') ||
      state.examSchedules[0];
    const yearMatch = activeExam?.hariTanggal?.match(/\b(20\d{2}|19\d{2})\b/);
    const examYear = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
    res.json({ ok: true, school: state.school, examYear });
  });

  // Proctor authentication endpoint
  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      return res.status(400).json({
        ok: false,
        message: 'Masukkan username dan kata sandi proktor.',
      });
    }

    const cleanedUser = username.trim().toLowerCase();
    const accounts = readAccounts();
    const registered = accounts.find((a) => a.username.toLowerCase() === cleanedUser);
    const store = readStore();

    if (registered) {
      if (!verifyPassword(password, registered.passwordHash)) {
        return res.status(401).json({
          ok: false,
          message: 'Username atau kata sandi proktor tidak sesuai.',
        });
      }
      const token = signProctorToken({
        role: 'proctor',
        username: registered.username,
        exp: Date.now() + 24 * 60 * 60 * 1000,
      });
      return res.json({
        ok: true,
        token,
        proctor: {
          username: registered.username,
          displayName: registered.displayName || store.school.proktorUtama || 'Proktor SICBT',
          role: 'PROKTOR_SERVER',
        },
      });
    }

    const validUser = process.env.PROCTOR_USERNAME || 'proktor';
    const validPass = process.env.PROCTOR_PASSWORD || 'sicbt2026';

    if (cleanedUser === validUser.toLowerCase() && password === validPass) {
      const token = signProctorToken({
        role: 'proctor',
        username: validUser,
        exp: Date.now() + 24 * 60 * 60 * 1000,
      });
      return res.json({
        ok: true,
        token,
        proctor: {
          username: validUser,
          displayName: store.school.proktorUtama || 'Proktor Utama SICBT',
          role: 'PROKTOR_SERVER',
        },
      });
    }

    return res.status(401).json({
      ok: false,
      message: 'Username atau kata sandi proktor tidak sesuai.',
    });
  });

  // Register new Proctor account
  app.post('/api/auth/register', (req, res) => {
    const { username, displayName, email, password, confirmPassword } = req.body || {};

    if (typeof displayName !== 'string' || displayName.trim().length < 2) {
      return res.status(400).json({
        ok: false,
        message: 'Nama lengkap proktor minimal 2 karakter.',
      });
    }
    if (typeof username !== 'string' || !/^[a-zA-Z0-9._-]{3,32}$/.test(username.trim())) {
      return res.status(400).json({
        ok: false,
        message: 'Username minimal 3 karakter (hanya huruf, angka, titik, atau garis bawah).',
      });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        ok: false,
        message: 'Kata sandi minimal 6 karakter.',
      });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({
        ok: false,
        message: 'Konfirmasi kata sandi tidak cocok.',
      });
    }

    const cleanedUser = username.trim().toLowerCase();
    const defaultUser = (process.env.PROCTOR_USERNAME || 'proktor').toLowerCase();
    const accounts = readAccounts();

    if (cleanedUser === defaultUser || accounts.some((a) => a.username.toLowerCase() === cleanedUser)) {
      return res.status(409).json({
        ok: false,
        message: 'Username sudah terdaftar. Gunakan username lain atau menu Lupa Password.',
      });
    }

    const nowIso = new Date().toISOString();
    const newAccount: ProctorAccount = {
      username: username.trim(),
      displayName: displayName.trim(),
      email: typeof email === 'string' ? email.trim() : '',
      passwordHash: hashPassword(password),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    writeAccounts([...accounts, newAccount]);
    return res.json({
      ok: true,
      message: `Akun proktor "${newAccount.username}" berhasil didaftarkan. Silakan login.`,
    });
  });

  // Forgot password / Reset Proctor password verified against school NPSN
  app.post('/api/auth/reset-password', (req, res) => {
    const { username, npsn, newPassword, confirmPassword } = req.body || {};

    if (typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ ok: false, message: 'Masukkan username proktor.' });
    }
    if (typeof npsn !== 'string' || !npsn.trim()) {
      return res.status(400).json({ ok: false, message: 'Masukkan NPSN Sekolah untuk verifikasi.' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ ok: false, message: 'Kata sandi baru minimal 6 karakter.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ ok: false, message: 'Konfirmasi kata sandi baru tidak cocok.' });
    }

    const store = readStore();
    if (npsn.trim() !== (store.school.npsn || '').trim()) {
      return res.status(403).json({
        ok: false,
        message: 'NPSN Sekolah tidak sesuai dengan data pada Setting Sekolah.',
      });
    }

    const cleanedUser = username.trim().toLowerCase();
    const defaultUser = (process.env.PROCTOR_USERNAME || 'proktor').toLowerCase();
    const accounts = readAccounts();
    const idx = accounts.findIndex((a) => a.username.toLowerCase() === cleanedUser);
    const nowIso = new Date().toISOString();

    if (idx >= 0) {
      const updated = accounts.map((a, i) =>
        i === idx
          ? {
              ...a,
              passwordHash: hashPassword(newPassword),
              updatedAt: nowIso,
            }
          : a
      );
      writeAccounts(updated);
      return res.json({
        ok: true,
        message: 'Kata sandi proktor berhasil diperbarui. Silakan login dengan sandi baru.',
      });
    }

    if (cleanedUser === defaultUser) {
      const migratedAccount: ProctorAccount = {
        username: process.env.PROCTOR_USERNAME || 'proktor',
        displayName: store.school.proktorUtama || 'Proktor Utama SICBT',
        email: '',
        passwordHash: hashPassword(newPassword),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      writeAccounts([...accounts, migratedAccount]);
      return res.json({
        ok: true,
        message: 'Kata sandi proktor berhasil diperbarui. Silakan login dengan sandi baru.',
      });
    }

    return res.status(404).json({
      ok: false,
      message: 'Username proktor tidak ditemukan.',
    });
  });

  // Get full proctor state (Proctor only)
  app.get('/api/state', requireProctorAuth, (_req, res) => {
    const state = readStore();
    res.json({ ok: true, state });
  });

  // Save full proctor state (Proctor only)
  app.put('/api/state', requireProctorAuth, (req, res) => {
    const body = req.body as Partial<ProctorState>;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ ok: false, message: 'Payload state tidak valid.' });
    }
    const current = readStore();
    const merged: ProctorState = {
      ...current,
      ...body,
    };
    const saved = writeStore(merged);
    return res.json({ ok: true, state: saved });
  });

  // Reset store back to initial sample data (Proctor only)
  app.post('/api/state/reset-demo', requireProctorAuth, (_req, res) => {
    const saved = writeStore(structuredClone(DEFAULT_PROCTOR_STATE));
    res.json({ ok: true, state: saved });
  });

  // Test Google Apps Script Web App connection (Proctor only)
  app.post('/api/apps-script/test', requireProctorAuth, async (req, res) => {
    const { appsScriptUrl } = req.body || {};
    if (!appsScriptUrl || typeof appsScriptUrl !== 'string' || !isValidAppsScriptUrl(appsScriptUrl)) {
      return res.status(400).json({
        ok: false,
        message: 'URL Web App Google Apps Script harus diawali https://script.google.com/...',
      });
    }

    try {
      const targetUrl = new URL(appsScriptUrl);
      targetUrl.searchParams.set('action', 'ping');
      const response = await fetch(targetUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
      });
      const text = await response.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(text);
      } catch {
        return res.status(502).json({
          ok: false,
          message:
            'Respon Apps Script bukan JSON valid. Pastikan Deployment Web App diset "Who has access: Anyone".',
        });
      }
      return res.json({ ok: Boolean(data.ok ?? true), data });
    } catch (error) {
      return res.status(502).json({
        ok: false,
        message: `Gagal terhubung ke Apps Script: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  });

  // Push full exam data & rekap nilai to Google Apps Script (Proctor only)
  app.post('/api/apps-script/sync', requireProctorAuth, async (req, res) => {
    const { appsScriptUrl, payload } = req.body || {};
    if (!appsScriptUrl || typeof appsScriptUrl !== 'string' || !isValidAppsScriptUrl(appsScriptUrl)) {
      return res.status(400).json({
        ok: false,
        message: 'URL Web App Google Apps Script tidak valid.',
      });
    }

    try {
      const response = await fetch(appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload || readStore()),
        redirect: 'follow',
      });
      const text = await response.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(text);
      } catch {
        return res.status(502).json({
          ok: false,
          message: 'Respon Apps Script tidak berbentuk JSON. Periksa izin akses deployment Web App.',
        });
      }
      return res.json({ ok: Boolean(data.ok ?? true), data });
    } catch (error) {
      return res.status(502).json({
        ok: false,
        message: `Sinkronisasi gagal: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  });

  // Pull students / teachers / rekap nilai from Google Spreadsheet via Apps Script (Proctor only)
  app.post('/api/apps-script/pull', requireProctorAuth, async (req, res) => {
    const { appsScriptUrl } = req.body || {};
    if (!appsScriptUrl || typeof appsScriptUrl !== 'string' || !isValidAppsScriptUrl(appsScriptUrl)) {
      return res.status(400).json({
        ok: false,
        message: 'URL Web App Google Apps Script tidak valid.',
      });
    }

    try {
      const targetUrl = new URL(appsScriptUrl);
      targetUrl.searchParams.set('action', 'pull');
      const response = await fetch(targetUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
      });
      const text = await response.text();
      const data = JSON.parse(text);
      return res.json({ ok: Boolean(data.ok ?? true), data });
    } catch (error) {
      return res.status(502).json({
        ok: false,
        message: `Gagal menarik data dari Spreadsheet: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  });

  // Vite middleware in dev, static serving in prod
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SICBT-Online Proctor Server running on http://localhost:${PORT}`);
  });
}

startServer();
