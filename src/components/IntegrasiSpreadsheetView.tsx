import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  PlugZap,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { ProctorState, SpreadsheetConfig, Student, Teacher } from '../types/sicbt';
import { APPS_SCRIPT_CODE_GS } from '../utils/appsScriptTemplate';

interface IntegrasiSpreadsheetViewProps {
  state: ProctorState;
  proctorToken: string;
  onUpdateSpreadsheetConfig: (next: SpreadsheetConfig) => void;
  onSyncNow: () => Promise<void>;
  onPullData: (students?: Student[], teachers?: Teacher[]) => void;
  isSyncing: boolean;
}

export const IntegrasiSpreadsheetView: React.FC<IntegrasiSpreadsheetViewProps> = ({
  state,
  proctorToken,
  onUpdateSpreadsheetConfig,
  onSyncNow,
  onPullData,
  isSyncing,
}) => {
  const [url, setUrl] = useState(state.spreadsheet.appsScriptUrl);
  const [sheetId, setSheetId] = useState(state.spreadsheet.spreadsheetId);
  const [autoSync, setAutoSync] = useState(state.spreadsheet.autoSync);
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSpreadsheetConfig({
      ...state.spreadsheet,
      appsScriptUrl: url.trim(),
      spreadsheetId: sheetId.trim(),
      autoSync,
    });
    setStatusMessage({
      type: 'success',
      text: 'Konfigurasi URL Google Apps Script & Spreadsheet berhasil disimpan.',
    });
  };

  const handleTestConnection = async () => {
    if (!url.trim()) {
      setStatusMessage({ type: 'error', text: 'Masukkan URL Web App Apps Script terlebih dahulu.' });
      return;
    }
    setTesting(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/apps-script/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${proctorToken}`,
        },
        body: JSON.stringify({ appsScriptUrl: url.trim() }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        setStatusMessage({
          type: 'error',
          text: result.message || 'Gagal terhubung ke Apps Script.',
        });
        return;
      }
      setStatusMessage({
        type: 'success',
        text: `Terhubung ke Spreadsheet "${result.data?.spreadsheetName || 'Google Sheets'}".`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Terjadi kesalahan jaringan saat menguji koneksi Apps Script.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handlePullFromSheet = async () => {
    if (!url.trim()) {
      setStatusMessage({ type: 'error', text: 'Masukkan URL Web App Apps Script terlebih dahulu.' });
      return;
    }
    setPulling(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/apps-script/pull', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${proctorToken}`,
        },
        body: JSON.stringify({ appsScriptUrl: url.trim() }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        setStatusMessage({
          type: 'error',
          text: result.message || 'Gagal menarik data dari Spreadsheet.',
        });
        return;
      }

      const rawStudents = Array.isArray(result.data?.students) ? result.data.students : [];
      const rawTeachers = Array.isArray(result.data?.teachers) ? result.data.teachers : [];

      const pulledStudents: Student[] | undefined =
        rawStudents.length > 0
          ? rawStudents.map((r: Record<string, unknown>, idx: number) => ({
              id: `stu-sheet-${Date.now()}-${idx}`,
              no: Number(r['No']) || idx + 1,
              fotoUrl: '',
              nomorUjian: String(r['Nomor Ujian'] || ''),
              namaSiswa: String(r['Nama Siswa'] || ''),
              kelas: String(r['Kelas'] || ''),
            }))
          : undefined;

      const pulledTeachers: Teacher[] | undefined =
        rawTeachers.length > 0
          ? rawTeachers.map((r: Record<string, unknown>, idx: number) => ({
              id: `tch-sheet-${Date.now()}-${idx}`,
              no: Number(r['No']) || idx + 1,
              namaGuru: String(r['Nama Guru'] || ''),
              mataPelajaran: String(r['Mata Pelajaran'] || ''),
            }))
          : undefined;

      onPullData(pulledStudents, pulledTeachers);
      setStatusMessage({
        type: 'success',
        text: `Berhasil menarik ${pulledStudents?.length || 0} siswa dan ${
          pulledTeachers?.length || 0
        } guru dari Spreadsheet.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Gagal menghubungi endpoint pull Apps Script.',
      });
    } finally {
      setPulling(false);
    }
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(APPS_SCRIPT_CODE_GS);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCode = () => {
    const blob = new Blob([APPS_SCRIPT_CODE_GS], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Code.gs';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const handleExportRekapExcel = () => {
    const kkm = state.bankConfig.kkm || 75;
    const rows = state.monitoring.map((m, idx) => ({
      No: idx + 1,
      'Nomor Ujian': m.nomorUjian,
      'Nama Siswa': m.namaSiswa,
      Kelas: m.kelas,
      'Mata Pelajaran': m.mataPelajaran,
      'Nilai PG': m.nilaiPG,
      'Nilai PGK': m.nilaiPGK,
      'Nilai Uraian': m.nilaiEssay,
      'Nilai Akhir': m.nilaiAkhir,
      KKM: kkm,
      Keterangan: m.nilaiAkhir >= kkm ? 'TUNTAS' : 'REMEDIAL',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Nilai');
    XLSX.writeFile(wb, 'rekap-nilai-sicbt.xlsx');
  };

  const spreadsheetOpenUrl = sheetId.trim()
    ? sheetId.startsWith('http')
      ? sheetId
      : `https://docs.google.com/spreadsheets/d/${sheetId.trim()}/edit`
    : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Integrasi Google Spreadsheet &amp; Apps Script
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hubungkan Server Proktor SICBT-Online ke Google Sheets untuk mengelola data ujian dan rekap nilai otomatis.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportRekapExcel}
          className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          <span>Unduh Rekap Nilai (.xlsx)</span>
        </button>
      </div>

      {statusMessage && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            statusMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Connection Form */}
      <form onSubmit={handleSaveConfig} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
            <h2 className="text-base font-semibold text-slate-900">
              Konfigurasi Web App Apps Script
            </h2>
          </div>
          {spreadsheetOpenUrl && (
            <a
              href={spreadsheetOpenUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
            >
              <span>Buka Google Spreadsheet</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              URL Web App Google Apps Script (/exec)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              ID atau Link Google Spreadsheet (Opsional)
            </label>
            <input
              type="text"
              value={sheetId}
              onChange={(e) => setSheetId(e.target.value)}
              placeholder="Contoh: 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-700"
            />
            <span>Sinkronkan otomatis setiap ada perubahan data &amp; nilai</span>
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <PlugZap className="h-4 w-4" />
              <span>{testing ? 'Menguji...' : 'Tes Koneksi'}</span>
            </button>

            <button
              type="button"
              onClick={handlePullFromSheet}
              disabled={pulling}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${pulling ? 'animate-spin' : ''}`} />
              <span>{pulling ? 'Menarik...' : 'Tarik Data dari Sheet'}</span>
            </button>

            <button
              type="submit"
              className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
            >
              Simpan Pengaturan
            </button>

            <button
              type="button"
              onClick={onSyncNow}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <UploadCloud className={`h-4 w-4 ${isSyncing ? 'animate-pulse' : ''}`} />
              <span>{isSyncing ? 'Mengirim...' : 'Sync Semua & Rekap Nilai'}</span>
            </button>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Status terakhir: <span className="font-medium text-slate-700">{state.spreadsheet.lastSyncMessage}</span>
          {state.spreadsheet.lastSyncedAt && (
            <span> · {new Date(state.spreadsheet.lastSyncedAt).toLocaleString('id-ID')}</span>
          )}
        </div>
      </form>

      {/* Apps Script Code.gs Generator */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Script Google Apps Script Siap Pakai (Code.gs)
            </h2>
            <p className="text-xs text-slate-500">
              Otomatis membuat tab Siswa, Guru_Mapel, Bank_Soal, Daftar_Hadir, Berita_Acara, Monitoring_Ujian, dan Rekap_Nilai.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Tersalin' : 'Salin Code.gs'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh Code.gs</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 p-6 text-xs text-slate-700 space-y-3">
            <div className="text-sm font-semibold text-slate-900">Langkah Pemasangan</div>
            <ol className="list-decimal pl-4 space-y-2 leading-relaxed">
              <li>Buka Google Spreadsheet baru di akun Google Anda.</li>
              <li>Klik menu <strong>Extensions → Apps Script</strong>.</li>
              <li>Salin seluruh kode <code className="font-mono font-semibold">Code.gs</code> di samping dan tempel ke editor Apps Script.</li>
              <li>Klik <strong>Deploy → New deployment → Web app</strong>.</li>
              <li>Atur <strong>Execute as: Me</strong> dan <strong>Who has access: Anyone</strong>.</li>
              <li>Salin URL Web App (<code className="font-mono">/exec</code>) ke kolom di atas, lalu klik <strong>Tes Koneksi</strong> dan <strong>Sync Semua</strong>.</li>
            </ol>
          </div>
          <div className="lg:col-span-8 max-h-96 overflow-auto bg-slate-950 p-5">
            <pre className="font-mono text-xs leading-relaxed text-slate-200 whitespace-pre">
              {APPS_SCRIPT_CODE_GS}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
