import React, { useEffect, useRef } from 'react';
import {
  Activity,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { ActiveMenu, SchoolSettings, SpreadsheetConfig } from '../types/sicbt';

interface SidebarLayoutProps {
  activeMenu: ActiveMenu;
  onSelectMenu: (menu: ActiveMenu) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onCloseSidebar: () => void;
  onLogout: () => void;
  school: SchoolSettings;
  proctorName: string;
  spreadsheet: SpreadsheetConfig;
  isSyncing: boolean;
  onQuickSync: () => void;
  appVersion: string;
  serverVersion: string;
  hasUpdateAvailable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  onInstallClick: () => void;
  onOpenVersionModal: () => void;
  children: React.ReactNode;
}

const MENU_ITEMS: { id: ActiveMenu; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'siswa', label: 'Data Siswa', icon: Users },
  { id: 'guru', label: 'Guru & Mata Pelajaran', icon: GraduationCap },
  { id: 'daftar-hadir', label: 'Daftar Hadir Siswa', icon: ClipboardCheck },
  { id: 'berita-acara', label: 'Berita Acara', icon: FileText },
  { id: 'bank-soal', label: 'Bank Soal', icon: BookOpen },
  { id: 'monitoring', label: 'Monitoring Ujian (ANBK)', icon: Activity },
  { id: 'setting-ujian', label: 'Setting Ujian', icon: Settings },
  { id: 'setting-sekolah', label: 'Setting Sekolah', icon: Building2 },
  { id: 'integrasi-spreadsheet', label: 'Spreadsheet & Apps Script', icon: FileSpreadsheet },
];

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeMenu,
  onSelectMenu,
  sidebarOpen,
  onToggleSidebar,
  onCloseSidebar,
  onLogout,
  school,
  proctorName,
  spreadsheet,
  isSyncing,
  onQuickSync,
  appVersion,
  serverVersion,
  hasUpdateAvailable,
  isInstalled,
  isOnline,
  onInstallClick,
  onOpenVersionModal,
  children,
}) => {
  const sidebarRef = useRef<HTMLElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  // Close sidebar whenever user clicks anywhere outside the sidebar element
  useEffect(() => {
    if (!sidebarOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(target) &&
        toggleBtnRef.current &&
        !toggleBtnRef.current.contains(target)
      ) {
        onCloseSidebar();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseSidebar();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [sidebarOpen, onCloseSidebar]);

  const currentItem = MENU_ITEMS.find((m) => m.id === activeMenu);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Header Bar (3-zone contract) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left Zone: Hamburger (Garis Tiga) + Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={toggleBtnRef}
              type="button"
              onClick={onToggleSidebar}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 shrink-0"
              aria-label="Buka atau tutup sidebar menu"
              aria-expanded={sidebarOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              {school.logoDataUrl && (
                <img
                  src={school.logoDataUrl}
                  alt={school.namaSekolah}
                  className="h-8 w-8 rounded object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                  referrerPolicy="no-referrer"
                />
              )}
              <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
                SICBT-Online
              </span>
            </div>
          </div>

          {/* Center Zone: Contextual Breadcrumb */}
          <div className="hidden md:flex items-center gap-2 text-sm text-slate-500 min-w-0">
            <span className="truncate">{school.namaSekolah}</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-slate-900 whitespace-nowrap">
              {currentItem?.label}
            </span>
          </div>

          {/* Right Zone: Install, Update, Sync & Logout Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}

            {hasUpdateAvailable && (
              <button
                type="button"
                onClick={onOpenVersionModal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5 text-emerald-700" />
                <span>Update v{serverVersion}</span>
              </button>
            )}

            {!isInstalled && (
              <button
                type="button"
                onClick={onInstallClick}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-blue-700" />
                <span className="hidden sm:inline">Instal Exam Proktor</span>
                <span className="sm:hidden">Instal</span>
              </button>
            )}

            <button
              type="button"
              onClick={spreadsheet.appsScriptUrl ? onQuickSync : () => onSelectMenu('integrasi-spreadsheet')}
              disabled={isSyncing}
              className="hidden md:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-blue-700' : ''}`} />
              <span>
                {isSyncing
                  ? 'Menyinkronkan...'
                  : spreadsheet.appsScriptUrl
                  ? 'Sync Spreadsheet'
                  : 'Hubungkan Sheet'}
              </span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Backdrop overlay when sidebar is open (clicking outside closes sidebar) */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[1px] transition-opacity"
          onClick={onCloseSidebar}
          aria-hidden="true"
        />
      )}

      {/* Collapsible Slide-Over Sidebar with Garis Tiga */}
      <aside
        ref={sidebarRef}
        className={`no-print fixed top-0 left-0 z-50 flex h-full w-72 flex-col border-r border-slate-200 bg-white shadow-xl transition-transform duration-200 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navigasi Server Proktor"
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCloseSidebar}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Tutup sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="leading-tight">
              <div className="text-sm font-bold text-slate-900">SICBT-Online</div>
              <div className="text-xs text-slate-500">Menu Server Proktor</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseSidebar}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectMenu(item.id);
                  onCloseSidebar();
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-2.5 bg-slate-50/70">
          <div className="text-xs text-slate-600">
            <div className="font-semibold text-slate-900 truncate">{proctorName}</div>
            <div className="truncate text-slate-500">{school.namaSekolah}</div>
          </div>

          {!isInstalled ? (
            <button
              type="button"
              onClick={() => {
                onCloseSidebar();
                onInstallClick();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Instal Exam Proktor</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Exam Proktor Terinstal</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onCloseSidebar();
              onOpenVersionModal();
            }}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            <span className="inline-flex items-center gap-2">
              <Info className="h-3.5 w-3.5 text-slate-500" />
              <span>Update & Versi</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-slate-900">
              {hasUpdateAvailable && (
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-label="Pembaruan tersedia" />
              )}
              v{appVersion}
            </span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar ke Login</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
};
