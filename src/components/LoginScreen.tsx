import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { SchoolSettings } from '../types/sicbt';

interface LoginScreenProps {
  school: SchoolSettings;
  onLoginSuccess: (proctor: { username: string; displayName: string; token: string }) => void;
  examYear?: string;
  appVersion?: string;
  hasUpdateAvailable?: boolean;
  isInstalled?: boolean;
  onInstallClick?: () => void;
  onOpenVersionModal?: () => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  school,
  onLoginSuccess,
  examYear = String(new Date().getFullYear()),
  appVersion = '1.2.0',
  hasUpdateAvailable = false,
  isInstalled = false,
  onInstallClick,
  onOpenVersionModal,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  // Login form state (empty by default)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register new proctor form state
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Forgot password form state
  const [forgotUsername, setForgotUsername] = useState('');
  const [forgotNpsn, setForgotNpsn] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setError('');
    setSuccessNotice('');
    setAuthMode(nextMode);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessNotice('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.token) {
        setError(data.message || 'Username atau kata sandi salah.');
        return;
      }
      onLoginSuccess({
        ...data.proctor,
        token: data.token,
      });
    } catch {
      setError('Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessNotice('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: regDisplayName,
          username: regUsername,
          email: regEmail,
          password: regPassword,
          confirmPassword: regConfirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || 'Gagal mendaftarkan proktor baru.');
        return;
      }
      setRegDisplayName('');
      setRegUsername('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');
      setUsername('');
      setPassword('');
      setAuthMode('login');
      setSuccessNotice(data.message || 'Akun proktor baru berhasil didaftarkan. Silakan login.');
    } catch {
      setError('Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessNotice('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: forgotUsername,
          npsn: forgotNpsn,
          newPassword: forgotNewPassword,
          confirmPassword: forgotConfirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || 'Gagal memperbarui kata sandi.');
        return;
      }
      setForgotUsername('');
      setForgotNpsn('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setUsername('');
      setPassword('');
      setAuthMode('login');
      setSuccessNotice(data.message || 'Kata sandi berhasil diperbarui. Silakan login.');
    } catch {
      setError('Tidak dapat terhubung ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10">
      <div
        className={`mx-auto w-full rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 shadow-sm ${
          authMode === 'login' ? 'max-w-md' : 'max-w-lg'
        }`}
      >
        {/* School Logo Header inside Login Box */}
        <div className="flex flex-col items-center text-center border-b border-slate-100 pb-6">
          {school.logoDataUrl ? (
            <img
              src={school.logoDataUrl}
              alt="Logo Sekolah"
              className="h-20 w-20 rounded-2xl border border-slate-200 bg-white object-contain p-1.5"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-blue-700">
              <ShieldCheck className="h-8 w-8" />
            </div>
          )}
          <h2 className="mt-4 text-xl font-bold text-slate-900">
            {authMode === 'login'
              ? 'Masuk Server Proktor'
              : authMode === 'register'
              ? 'Daftar Proktor Baru'
              : 'Reset Kata Sandi Proktor'}
          </h2>
        </div>

        {/* Auth Form Body */}
        <div>

          {successNotice && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successNotice}</span>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* MODE 1: LOGIN */}
          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-5" autoComplete="off">
              <div>
                <label htmlFor="proctor-username" className="block text-sm font-medium text-slate-700">
                  Username Proktor
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="proctor-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    autoComplete="off"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    placeholder="Masukkan username proktor"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="proctor-password" className="block text-sm font-medium text-slate-700">
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="proctor-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    placeholder="Masukkan kata sandi"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
              >
                <LogIn className="h-4 w-4" />
                <span>{loading ? 'Memverifikasi...' : 'Masuk ke Server Proktor'}</span>
              </button>

              <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">Belum memiliki akun proktor?</span>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <UserPlus className="h-3.5 w-3.5 text-blue-700" />
                  <span>Daftar Proktor Baru</span>
                </button>
              </div>
            </form>
          )}

          {/* MODE 2: REGISTER PROKTOR BARU */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Nama Lengkap Proktor</label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={regDisplayName}
                      onChange={(e) => setRegDisplayName(e.target.value)}
                      required
                      placeholder="Contoh: Ahmad Budi, S.Kom."
                      className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Username Proktor</label>
                  <input
                    type="text"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    required
                    placeholder="Minimal 3 karakter"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Email / No. HP (Opsional)</label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="proktor@sekolah.sch.id"
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Kata Sandi</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Minimal 6 karakter"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Konfirmasi Kata Sandi</label>
                  <input
                    type="password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Ulangi kata sandi"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kembali ke Login</span>
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{loading ? 'Mendaftarkan...' : 'Daftarkan Proktor'}</span>
                </button>
              </div>
            </form>
          )}

          {/* MODE 3: LUPA PASSWORD */}
          {authMode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Masukkan Username Proktor dan verifikasi <strong>NPSN Sekolah</strong> sesuai Setting Sekolah untuk mengatur ulang kata sandi Anda.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Username Proktor</label>
                  <input
                    type="text"
                    value={forgotUsername}
                    onChange={(e) => setForgotUsername(e.target.value)}
                    required
                    placeholder="Masukkan username Anda"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Verifikasi NPSN Sekolah</label>
                  <input
                    type="text"
                    value={forgotNpsn}
                    onChange={(e) => setForgotNpsn(e.target.value)}
                    required
                    placeholder="Contoh: 20109876"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Kata Sandi Baru</label>
                  <input
                    type="password"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Minimal 6 karakter"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Konfirmasi Sandi Baru</label>
                  <input
                    type="password"
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Ulangi kata sandi baru"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kembali ke Login</span>
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>{loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Exam Proktor Install & App Version Bar */}
      <div className="mx-auto mt-5 flex w-full max-w-md flex-wrap items-center justify-center gap-3">
        {!isInstalled && onInstallClick && (
          <button
            type="button"
            onClick={onInstallClick}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5 text-blue-700" />
            <span>Instal Exam Proktor</span>
          </button>
        )}

        {onOpenVersionModal && (
          <button
            type="button"
            onClick={onOpenVersionModal}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 shadow-xs transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${hasUpdateAvailable ? 'text-emerald-600' : 'text-slate-500'}`} />
            <span>Versi {appVersion}</span>
            {hasUpdateAvailable && (
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                Update
              </span>
            )}
          </button>
        )}
      </div>

      {/* Copyright Footer */}
      <p className="mx-auto mt-4 max-w-md text-center text-xs text-slate-500">
        Copyright &copy; {school.namaSekolah || 'Sekolah'} &middot; SICBT Online {examYear}
      </p>
    </div>
  );
};
