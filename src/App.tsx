import React, { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PROCTOR_STATE } from './data/defaultState';
import {
  ActiveMenu,
  AttendanceRecord,
  BeritaAcaraRecord,
  ExamSchedule,
  MonitoringSession,
  ProctorState,
  QuestionBankConfig,
  QuestionItem,
  SchoolSettings,
  SpreadsheetConfig,
  Student,
  Teacher,
} from './types/sicbt';
import { LoginScreen } from './components/LoginScreen';
import { SidebarLayout } from './components/SidebarLayout';
import { DashboardView } from './components/DashboardView';
import { SiswaView } from './components/SiswaView';
import { GuruView } from './components/GuruView';
import { DaftarHadirView } from './components/DaftarHadirView';
import { BeritaAcaraView } from './components/BeritaAcaraView';
import { BankSoalView } from './components/BankSoalView';
import { MonitoringAnbkView } from './components/MonitoringAnbkView';
import { SettingUjianView } from './components/SettingUjianView';
import { SettingSekolahView } from './components/SettingSekolahView';
import { IntegrasiSpreadsheetView } from './components/IntegrasiSpreadsheetView';
import { AppVersionModal } from './components/AppVersionModal';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useAppUpdate } from './hooks/useAppUpdate';
import {
  generateExamToken,
  getTokenRemainingSeconds,
  TOKEN_RELEASE_INTERVAL_MINUTES,
} from './utils/tokenUtils';

const STORAGE_KEY = 'sicbt_proctor_state_v1';

function extractExamYear(schedules: ExamSchedule[], activeExamId: string): string {
  const activeExam =
    schedules.find((e) => e.id === activeExamId) ||
    schedules.find((e) => e.status === 'Aktif') ||
    schedules[0];
  const match = activeExam?.hariTanggal?.match(/\b(20\d{2}|19\d{2})\b/);
  if (match) return match[1];
  if (activeExam?.tokenReleasedAt) {
    const parsed = new Date(activeExam.tokenReleasedAt);
    if (!Number.isNaN(parsed.getTime())) {
      return String(parsed.getFullYear());
    }
  }
  return String(new Date().getFullYear());
}

export default function App() {
  // Server-issued Bearer session kept strictly in React memory
  const [proctorSession, setProctorSession] = useState<{
    username: string;
    displayName: string;
    token: string;
  } | null>(null);

  const [state, setState] = useState<ProctorState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_PROCTOR_STATE, ...JSON.parse(raw) };
      }
    } catch {
      // Ignore invalid localStorage
    }
    return DEFAULT_PROCTOR_STATE;
  });

  const [activeMenu, setActiveMenu] = useState<ActiveMenu>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [globalToast, setGlobalToast] = useState<string | null>(null);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [versionModalTab, setVersionModalTab] = useState<'update' | 'install'>('update');
  const [publicExamYear, setPublicExamYear] = useState<string | null>(null);

  const isOnline = useOnlineStatus();
  const { canNativeInstall, isInstalled, isIOS, triggerInstall } = usePWAInstall();
  const {
    currentVersion,
    buildDate,
    serverVersion,
    hasUpdateAvailable,
    checkStatus,
    checkError,
    lastCheckedAt,
    isApplyingUpdate,
    checkForUpdates,
    applyUpdate,
  } = useAppUpdate();

  // Load public school branding before login
  useEffect(() => {
    let active = true;
    fetch('/api/school/public')
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.ok && data?.school) {
          setState((prev) => ({
            ...prev,
            school: {
              ...prev.school,
              ...data.school,
              logoDataUrl: data.school.logoDataUrl || prev.school.logoDataUrl,
            },
          }));
          if (typeof data.examYear === 'string' && data.examYear) {
            setPublicExamYear(data.examYear);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Load full authoritative state once Proctor authenticates
  useEffect(() => {
    if (!proctorSession?.token) return;
    let active = true;
    fetch('/api/state', {
      headers: { Authorization: `Bearer ${proctorSession.token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.ok && data?.state) {
          setState(data.state);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.state));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [proctorSession?.token]);

  const showToast = useCallback((msg: string) => {
    setGlobalToast(msg);
    setTimeout(() => setGlobalToast(null), 3500);
  }, []);

  const syncToAppsScript = useCallback(
    async (targetState: ProctorState, silent = false) => {
      const url = targetState.spreadsheet.appsScriptUrl?.trim();
      if (!url || !proctorSession?.token) return;
      setIsSyncing(true);
      try {
        const res = await fetch('/api/apps-script/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${proctorSession.token}`,
          },
          body: JSON.stringify({ appsScriptUrl: url, payload: targetState }),
        });
        const result = await res.json();
        const nowIso = new Date().toISOString();
        setState((prev) => {
          const next: ProctorState = {
            ...prev,
            spreadsheet: {
              ...prev.spreadsheet,
              lastSyncedAt: nowIso,
              lastSyncStatus: res.ok && result.ok ? 'success' : 'error',
              lastSyncMessage:
                result.data?.message ||
                result.message ||
                (res.ok ? 'Sinkronisasi berhasil.' : 'Sinkronisasi gagal.'),
            },
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          return next;
        });
        if (!silent) {
          showToast(
            res.ok && result.ok
              ? 'Data ujian & rekap nilai berhasil disinkronkan ke Google Spreadsheet.'
              : result.message || 'Gagal menyinkronkan ke Spreadsheet.'
          );
        }
      } catch {
        if (!silent) showToast('Gagal terhubung ke server sinkronisasi Spreadsheet.');
      } finally {
        setIsSyncing(false);
      }
    },
    [showToast, proctorSession?.token]
  );

  // Save state to server & localStorage whenever state mutates
  const persistState = useCallback(
    (updater: (prev: ProctorState) => ProctorState) => {
      setState((prev) => {
        const next = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        if (proctorSession?.token) {
          fetch('/api/state', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${proctorSession.token}`,
            },
            body: JSON.stringify(next),
          }).catch(() => {});
        }

        if (next.spreadsheet.autoSync && next.spreadsheet.appsScriptUrl) {
          void syncToAppsScript(next, true);
        }
        return next;
      });
    },
    [syncToAppsScript, proctorSession?.token]
  );

  const handleRefreshActiveToken = useCallback(() => {
    const nextToken = generateExamToken();
    const nowIso = new Date().toISOString();
    persistState((prev) => {
      const targetId =
        prev.examSchedules.find((e) => e.id === prev.activeExamId)?.id ||
        prev.examSchedules.find((e) => e.status === 'Aktif')?.id ||
        prev.examSchedules[0]?.id;
      if (!targetId) return prev;
      return {
        ...prev,
        examSchedules: prev.examSchedules.map((s) =>
          s.id === targetId
            ? {
                ...s,
                tokenSoal: nextToken,
                tokenIntervalMinutes: TOKEN_RELEASE_INTERVAL_MINUTES,
                tokenReleasedAt: nowIso,
              }
            : s
        ),
      };
    });
    showToast(`Token Soal baru dirilis: ${nextToken} (Interval 15 menit).`);
  }, [persistState, showToast]);

  // Automatic 15-minute token release interval while an exam is Active
  useEffect(() => {
    if (!proctorSession?.token) return;
    const interval = window.setInterval(() => {
      const currentActive =
        state.examSchedules.find((e) => e.id === state.activeExamId) ||
        state.examSchedules.find((e) => e.status === 'Aktif');
      if (!currentActive || currentActive.status !== 'Aktif') return;

      const remaining = getTokenRemainingSeconds(
        currentActive.tokenReleasedAt,
        currentActive.tokenIntervalMinutes || TOKEN_RELEASE_INTERVAL_MINUTES
      );
      if (remaining <= 0) {
        handleRefreshActiveToken();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [proctorSession?.token, state.examSchedules, state.activeExamId, handleRefreshActiveToken]);

  const handleLoginSuccess = (proctor: { username: string; displayName: string; token: string }) => {
    setProctorSession(proctor);
    setActiveMenu('dashboard');
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    setProctorSession(null);
    setSidebarOpen(false);
  };

  const handleInstallExamProktor = useCallback(async () => {
    const result = await triggerInstall();
    if (result === 'accepted') {
      showToast('SICBT-Online Exam Proktor berhasil dipasang ke perangkat.');
    } else if (result === 'ios-guide' || result === 'manual-guide') {
      setVersionModalTab('install');
      setVersionModalOpen(true);
    }
  }, [triggerInstall, showToast]);

  const handleOpenVersionModal = useCallback(() => {
    setVersionModalTab('update');
    setVersionModalOpen(true);
  }, []);

  const versionModalElement = (
    <AppVersionModal
      open={versionModalOpen}
      initialTab={versionModalTab}
      onClose={() => setVersionModalOpen(false)}
      currentVersion={currentVersion}
      buildDate={buildDate}
      serverVersion={serverVersion}
      hasUpdateAvailable={hasUpdateAvailable}
      checkStatus={checkStatus}
      checkError={checkError}
      lastCheckedAt={lastCheckedAt}
      isApplyingUpdate={isApplyingUpdate}
      onCheckUpdates={checkForUpdates}
      onApplyUpdate={applyUpdate}
      isOnline={isOnline}
      isInstalled={isInstalled}
      isIOS={isIOS}
      canNativeInstall={canNativeInstall}
      onTriggerInstall={handleInstallExamProktor}
    />
  );

  const resolvedExamYear =
    proctorSession || !publicExamYear
      ? extractExamYear(state.examSchedules, state.activeExamId)
      : publicExamYear;

  if (!proctorSession) {
    return (
      <>
        <LoginScreen
          school={state.school}
          onLoginSuccess={handleLoginSuccess}
          examYear={resolvedExamYear}
          appVersion={currentVersion}
          hasUpdateAvailable={hasUpdateAvailable}
          isInstalled={isInstalled}
          onInstallClick={() => void handleInstallExamProktor()}
          onOpenVersionModal={handleOpenVersionModal}
        />
        {versionModalElement}
        {globalToast && (
          <div className="no-print fixed bottom-5 right-5 z-50 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
            {globalToast}
          </div>
        )}
      </>
    );
  }

  const activeExam =
    state.examSchedules.find((e) => e.id === state.activeExamId) ||
    state.examSchedules.find((e) => e.status === 'Aktif') ||
    state.examSchedules[0];

  return (
    <>
      <SidebarLayout
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onCloseSidebar={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        school={state.school}
        proctorName={proctorSession.displayName}
        spreadsheet={state.spreadsheet}
        isSyncing={isSyncing}
        onQuickSync={() => void syncToAppsScript(state)}
        appVersion={currentVersion}
        serverVersion={serverVersion.version}
        hasUpdateAvailable={hasUpdateAvailable}
        isInstalled={isInstalled}
        isOnline={isOnline}
        onInstallClick={() => void handleInstallExamProktor()}
        onOpenVersionModal={handleOpenVersionModal}
      >
        {activeMenu === 'dashboard' && (
          <DashboardView
            state={state}
            onNavigate={setActiveMenu}
            onSyncSpreadsheet={() => void syncToAppsScript(state)}
            isSyncing={isSyncing}
          />
        )}

        {activeMenu === 'siswa' && (
          <SiswaView
            students={state.students}
            onChangeStudents={(next: Student[]) =>
              persistState((prev) => ({ ...prev, students: next }))
            }
          />
        )}

        {activeMenu === 'guru' && (
          <GuruView
            teachers={state.teachers}
            onChangeTeachers={(next: Teacher[]) =>
              persistState((prev) => ({ ...prev, teachers: next }))
            }
          />
        )}

        {activeMenu === 'daftar-hadir' && (
          <DaftarHadirView
            school={state.school}
            students={state.students}
            teachers={state.teachers}
            attendances={state.attendances}
            onChangeAttendances={(next: AttendanceRecord[]) =>
              persistState((prev) => ({ ...prev, attendances: next }))
            }
          />
        )}

        {activeMenu === 'berita-acara' && (
          <BeritaAcaraView
            school={state.school}
            students={state.students}
            teachers={state.teachers}
            examSchedules={state.examSchedules}
            beritaAcaraList={state.beritaAcaraList}
            onChangeBeritaAcara={(next: BeritaAcaraRecord[]) =>
              persistState((prev) => ({ ...prev, beritaAcaraList: next }))
            }
          />
        )}

        {activeMenu === 'bank-soal' && (
          <BankSoalView
            bankConfig={state.bankConfig}
            questions={state.questions}
            teachers={state.teachers}
            onChangeBankConfig={(next: QuestionBankConfig) =>
              persistState((prev) => ({ ...prev, bankConfig: next }))
            }
            onChangeQuestions={(next: QuestionItem[]) =>
              persistState((prev) => ({ ...prev, questions: next }))
            }
          />
        )}

        {activeMenu === 'monitoring' && (
          <MonitoringAnbkView
            school={state.school}
            activeExam={activeExam}
            students={state.students}
            bankConfig={state.bankConfig}
            sessions={state.monitoring}
            onChangeSessions={(next: MonitoringSession[]) =>
              persistState((prev) => ({ ...prev, monitoring: next }))
            }
            onRefreshToken={handleRefreshActiveToken}
          />
        )}

        {activeMenu === 'setting-ujian' && (
          <SettingUjianView
            schedules={state.examSchedules}
            activeExamId={state.activeExamId}
            teachers={state.teachers}
            onChangeSchedules={(nextSchedules: ExamSchedule[], nextActiveId: string) =>
              persistState((prev) => ({
                ...prev,
                examSchedules: nextSchedules,
                activeExamId: nextActiveId,
              }))
            }
          />
        )}

        {activeMenu === 'setting-sekolah' && (
          <SettingSekolahView
            school={state.school}
            onSaveSchool={(next: SchoolSettings) =>
              persistState((prev) => ({ ...prev, school: next }))
            }
          />
        )}

        {activeMenu === 'integrasi-spreadsheet' && (
          <IntegrasiSpreadsheetView
            state={state}
            proctorToken={proctorSession.token}
            onUpdateSpreadsheetConfig={(next: SpreadsheetConfig) =>
              persistState((prev) => ({ ...prev, spreadsheet: next }))
            }
            onSyncNow={() => syncToAppsScript(state)}
            onPullData={(pulledStudents, pulledTeachers) =>
              persistState((prev) => ({
                ...prev,
                students: pulledStudents && pulledStudents.length > 0 ? pulledStudents : prev.students,
                teachers: pulledTeachers && pulledTeachers.length > 0 ? pulledTeachers : prev.teachers,
              }))
            }
            isSyncing={isSyncing}
          />
        )}
      </SidebarLayout>

      {versionModalElement}

      {globalToast && (
        <div className="no-print fixed bottom-5 right-5 z-50 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
          {globalToast}
        </div>
      )}
    </>
  );
}
