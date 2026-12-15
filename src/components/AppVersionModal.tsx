import React from 'react';
import {
  CheckCircle2,
  Download,
  Info,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { ServerVersionPayload, UpdateCheckStatus } from '../hooks/useAppUpdate';

interface AppVersionModalProps {
  open: boolean;
  initialTab?: 'update' | 'install';
  onClose: () => void;
  currentVersion: string;
  buildDate: string;
  serverVersion: ServerVersionPayload;
  hasUpdateAvailable: boolean;
  checkStatus: UpdateCheckStatus;
  checkError: string;
  lastCheckedAt: string | null;
  isApplyingUpdate: boolean;
  onCheckUpdates: () => Promise<'update-available' | 'up-to-date' | 'error'>;
  onApplyUpdate: () => Promise<void>;
  isOnline: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  canNativeInstall: boolean;
  onTriggerInstall: () => Promise<void>;
}

export const AppVersionModal: React.FC<AppVersionModalProps> = ({
  open,
  initialTab = 'update',
  onClose,
  currentVersion,
  buildDate,
  serverVersion,
  hasUpdateAvailable,
  checkStatus,
  checkError,
  lastCheckedAt,
  isApplyingUpdate,
  onCheckUpdates,
  onApplyUpdate,
  isOnline,
  isInstalled,
  isIOS,
  canNativeInstall,
  onTriggerInstall,
}) => {
  const [activeTab, setActiveTab] = React.useState<'update' | 'install'>(initialTab);

  React.useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const formattedLastCheck = lastCheckedAt
    ? new Date(lastCheckedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Belum diperiksa';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-version-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 id="app-version-modal-title" className="text-base font-bold text-slate-900">
                Aplikasi Exam Proktor & Pembaruan Versi
              </h3>
              <p className="text-xs text-slate-500">
                SICBT-Online Proctor Server · Versi Terpasang v{currentVersion}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6">
          <button
            type="button"
            onClick={() => setActiveTab('update')}
            className={`border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              activeTab === 'update'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Update Aplikasi & Versi
            {hasUpdateAvailable && (
              <span className="ml-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('install')}
            className={`border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              activeTab === 'install'
                ? 'border-blue-700 text-blue-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Instal Exam Proktor
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'update' ? (
            <>
              {/* Version & Status Summary Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Versi Aplikasi
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900">
                    v{currentVersion}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">Build {buildDate}</div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Versi Server
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900">
                    v{serverVersion.version}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Dicek: {formattedLastCheck}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Status Koneksi
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    {isOnline ? (
                      <>
                        <Wifi className="h-4 w-4 text-emerald-600" />
                        <span>Terhubung</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="h-4 w-4 text-amber-600" />
                        <span>Mode Offline</span>
                      </>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {isInstalled ? 'Terinstal (Standalone)' : 'Browser Web'}
                  </div>
                </div>
              </div>

              {/* Update Banner */}
              {hasUpdateAvailable ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                      <div>
                        <div className="text-sm font-bold text-emerald-900">
                          Pembaruan Tersedia (v{serverVersion.version})
                        </div>
                        <p className="mt-0.5 text-xs text-emerald-800">
                          Versi baru aplikasi Exam Proktor telah siap dipasang tanpa menghapus data ujian lokal Anda.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onApplyUpdate()}
                      disabled={isApplyingUpdate}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isApplyingUpdate ? 'animate-spin' : ''}`} />
                      <span>{isApplyingUpdate ? 'Memperbarui...' : 'Perbarui Aplikasi Sekarang'}</span>
                    </button>
                  </div>
                </div>
              ) : checkStatus === 'error' ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                  {checkError || 'Tidak dapat memeriksa pembaruan saat ini.'}
                </div>
              ) : (
                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-700" />
                    <span>
                      {checkStatus === 'checking'
                        ? 'Sedang memeriksa pembaruan dari server...'
                        : `Exam Proktor sudah menggunakan versi terbaru (v${currentVersion}).`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onCheckUpdates()}
                    disabled={checkStatus === 'checking' || !isOnline}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${checkStatus === 'checking' ? 'animate-spin text-blue-700' : ''}`}
                    />
                    <span>{checkStatus === 'checking' ? 'Memeriksa...' : 'Cek Update'}</span>
                  </button>
                </div>
              )}

              {/* Release Notes / Riwayat Pembaruan */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Catatan Rilis & Riwayat Versi
                </h4>
                <div className="space-y-3">
                  {serverVersion.releaseNotes.map((note) => (
                    <div
                      key={note.version}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                            v{note.version}
                          </span>
                          <span className="text-sm font-semibold text-slate-900">{note.title}</span>
                        </div>
                        <span className="text-xs text-slate-500">{note.date}</span>
                      </div>
                      <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                        {note.highlights.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {isInstalled ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-emerald-900">
                      Exam Proktor Sudah Terinstal
                    </div>
                    <p className="mt-1 text-xs text-emerald-800 leading-relaxed">
                      Aplikasi saat ini berjalan dalam mode standalone Exam Proktor dan siap digunakan dari desktop maupun layar utama perangkat Anda.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <Download className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          Pasang Exam Proktor di Perangkat Anda
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Akses cepat dari desktop/layar utama dengan tampilan jendela mandiri dan dukungan cache offline.
                        </p>
                      </div>
                    </div>
                    {canNativeInstall && (
                      <button
                        type="button"
                        onClick={() => void onTriggerInstall()}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"
                      >
                        <Download className="h-4 w-4" />
                        <span>Instal Sekarang</span>
                      </button>
                    )}
                  </div>

                  {isIOS ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Smartphone className="h-4 w-4 text-blue-700" />
                        <span>Panduan Instalasi di iPhone / iPad (Safari)</span>
                      </div>
                      <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-600">
                        <li>Pastikan halaman ini dibuka menggunakan browser <strong>Safari</strong>.</li>
                        <li>Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah/atas Safari.</li>
                        <li>Gulir lalu pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.</li>
                        <li>Ketuk <strong>Tambah</strong> untuk menampilkan ikon <strong>Exam Proktor</strong>.</li>
                      </ol>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <Info className="h-4 w-4 text-blue-700" />
                        <span>Panduan Instalasi Desktop / ChromeOS / Android</span>
                      </div>
                      <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-600">
                        <li>Buka alamat Server Proktor ini di tab penuh <strong>Google Chrome</strong> atau <strong>Microsoft Edge</strong>.</li>
                        <li>Klik ikon <strong>Instal (Install App)</strong> di sisi kanan bilah alamat browser, atau buka menu titik tiga &rarr; <strong>Save and Share / Apps &rarr; Install SICBT-Online Exam Proktor</strong>.</li>
                        <li>Pada perangkat Android, ketuk menu browser lalu pilih <strong>Instal aplikasi / Tambahkan ke layar utama</strong>.</li>
                      </ol>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3">
          <span className="text-xs text-slate-500">
            Channel: <strong className="text-slate-700 uppercase">{serverVersion.channel}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
