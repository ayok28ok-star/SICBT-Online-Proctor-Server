import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Lock,
  MonitorCheck,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  ExamSchedule,
  MonitoringSession,
  MonitoringStatus,
  QuestionBankConfig,
  SchoolSettings,
  Student,
} from '../types/sicbt';
import { ConfirmDialog } from './ConfirmDialog';
import {
  formatTokenCountdown,
  getTokenRemainingSeconds,
  TOKEN_RELEASE_INTERVAL_MINUTES,
} from '../utils/tokenUtils';

interface MonitoringAnbkViewProps {
  school: SchoolSettings;
  activeExam?: ExamSchedule;
  students: Student[];
  bankConfig: QuestionBankConfig;
  sessions: MonitoringSession[];
  onChangeSessions: (next: MonitoringSession[]) => void;
  onRefreshToken?: () => void;
}

export const MonitoringAnbkView: React.FC<MonitoringAnbkViewProps> = ({
  school,
  activeExam,
  students,
  bankConfig,
  sessions,
  onChangeSessions,
  onRefreshToken,
}) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const tokenRemainingSeconds = useMemo(() => {
    void tick;
    if (!activeExam) return TOKEN_RELEASE_INTERVAL_MINUTES * 60;
    return getTokenRemainingSeconds(
      activeExam.tokenReleasedAt,
      activeExam.tokenIntervalMinutes || TOKEN_RELEASE_INTERVAL_MINUTES
    );
  }, [activeExam, tick]);
  const [search, setSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MonitoringSession | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const classOptions = useMemo(() => {
    const set = new Set(sessions.map((s) => s.kelas).filter(Boolean));
    return Array.from(set).sort();
  }, [sessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      const matchKelas = filterKelas === 'ALL' || s.kelas === filterKelas;
      const matchStatus = filterStatus === 'ALL' || s.status === filterStatus;
      const matchQuery =
        !q ||
        s.namaSiswa.toLowerCase().includes(q) ||
        s.nomorUjian.toLowerCase().includes(q);
      return matchKelas && matchStatus && matchQuery;
    });
  }, [sessions, search, filterKelas, filterStatus]);

  const stats = useMemo(
    () => ({
      total: sessions.length,
      mengerjakan: sessions.filter((s) => s.status === 'Mengerjakan').length,
      selesai: sessions.filter((s) => s.status === 'Selesai').length,
      terkunci: sessions.filter((s) => s.status === 'Terkunci').length,
      trouble: sessions.filter((s) => s.status === 'Trouble').length,
      belum: sessions.filter((s) => s.status === 'Belum Mulai').length,
    }),
    [sessions]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length && filtered.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((s) => s.id));
    }
  };

  const handleResetSession = (ids: string[]) => {
    if (ids.length === 0) return;
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour12: false });
    const updated = sessions.map((s) =>
      ids.includes(s.id)
        ? {
            ...s,
            status: 'Mengerjakan' as MonitoringStatus,
            tokenDigunakan: activeExam?.tokenSoal || s.tokenDigunakan,
            terakhirAktif: nowTime,
            catatanTrouble: 'Sesi direset proktor, peserta dapat melanjutkan ujian.',
          }
        : s
    );
    onChangeSessions(updated);
    setSelectedIds([]);
    setNotice(`${ids.length} peserta berhasil di-Reset untuk melanjutkan ujian.`);
  };

  const handleLockToggle = (ids: string[], forceLock?: boolean) => {
    if (ids.length === 0) return;
    const updated = sessions.map((s) => {
      if (!ids.includes(s.id)) return s;
      const shouldLock = forceLock ?? s.status !== 'Terkunci';
      return {
        ...s,
        status: (shouldLock ? 'Terkunci' : 'Mengerjakan') as MonitoringStatus,
        catatanTrouble: shouldLock
          ? 'Dikunci sementara oleh proktor.'
          : 'Kunci dibuka oleh proktor.',
      };
    });
    onChangeSessions(updated);
    setSelectedIds([]);
    setNotice(`Status kunci ${ids.length} peserta berhasil diperbarui.`);
  };

  const handleSyncStudentsToMonitoring = () => {
    const existingStudentIds = new Set(sessions.map((s) => s.nomorUjian));
    const additions: MonitoringSession[] = students
      .filter((st) => !existingStudentIds.has(st.nomorUjian))
      .map((st, idx) => ({
        id: `mon-${Date.now()}-${idx}`,
        studentId: st.id,
        nomorUjian: st.nomorUjian,
        namaSiswa: st.namaSiswa,
        kelas: st.kelas,
        mataPelajaran: activeExam?.mataPelajaran || bankConfig.mataPelajaran,
        status: 'Belum Mulai',
        sisaWaktuMenit: 120,
        soalDijawab: 0,
        totalSoal: 40,
        nilaiPG: 0,
        nilaiPGK: 0,
        nilaiEssay: 0,
        nilaiAkhir: 0,
        ipClient: '-',
        tokenDigunakan: '-',
        terakhirAktif: '-',
      }));

    if (additions.length === 0) {
      setNotice('Semua siswa dari menu Data Siswa sudah masuk dalam daftar monitoring.');
      return;
    }
    onChangeSessions([...sessions, ...additions]);
    setNotice(`${additions.length} siswa baru disinkronkan ke Monitoring Ujian.`);
  };

  const getStatusTextClass = (status: MonitoringStatus) => {
    switch (status) {
      case 'Mengerjakan':
        return 'text-blue-700 font-semibold';
      case 'Selesai':
        return 'text-emerald-700 font-semibold';
      case 'Terkunci':
        return 'text-amber-700 font-semibold';
      case 'Trouble':
        return 'text-red-700 font-semibold';
      default:
        return 'text-slate-500 font-medium';
    }
  };

  return (
    <div className="space-y-5">
      {/* ANBK-Style Dark Proctor Header Console */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-white">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
              <MonitorCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">
                {school.namaSekolah} · ID Server NPSN-{school.npsn}
              </div>
              <h1 className="text-xl font-bold tracking-tight">
                Monitoring Ujian Proktor (ANBK Mode)
              </h1>
              <div className="mt-1 text-xs text-slate-300">
                Mapel Aktif: <span className="font-semibold text-white">{activeExam?.mataPelajaran || bankConfig.mataPelajaran}</span>{' '}
                · {activeExam?.sesi || 'Sesi 1'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2">
              <div className="text-[11px] text-slate-400">Token Soal</div>
              <div className="font-mono text-lg font-bold tracking-widest text-emerald-400">
                {activeExam?.tokenSoal || '------'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 flex items-center gap-3">
              <div>
                <div className="text-[11px] text-slate-400">Rilis Token (15 Menit)</div>
                <div className="inline-flex items-center gap-1.5 font-mono text-lg font-bold text-blue-300 tabular-nums">
                  <Clock className="h-4 w-4" />
                  <span>{formatTokenCountdown(tokenRemainingSeconds)}</span>
                </div>
              </div>
              {onRefreshToken && (
                <button
                  type="button"
                  onClick={onRefreshToken}
                  className="rounded border border-slate-600 bg-slate-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-600"
                  title="Rilis Token Soal Baru Sekarang"
                >
                  Rilis
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleSyncStudentsToMonitoring}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Muat Siswa Baru</span>
            </button>
          </div>
        </div>

        {/* ANBK Status Counter Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <div className="text-[11px] text-slate-400">Total Peserta</div>
            <div className="font-mono text-xl font-bold tabular-nums">{stats.total}</div>
          </div>
          <div>
            <div className="text-[11px] text-blue-300">Mengerjakan</div>
            <div className="font-mono text-xl font-bold text-blue-300 tabular-nums">
              {stats.mengerjakan}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-emerald-300">Selesai</div>
            <div className="font-mono text-xl font-bold text-emerald-300 tabular-nums">
              {stats.selesai}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-amber-300">Terkunci</div>
            <div className="font-mono text-xl font-bold text-amber-300 tabular-nums">
              {stats.terkunci}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-red-300">Trouble</div>
            <div className="font-mono text-xl font-bold text-red-300 tabular-nums">
              {stats.trouble}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Belum Login</div>
            <div className="font-mono text-xl font-bold text-slate-300 tabular-nums">
              {stats.belum}
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-800">
          {notice}
        </div>
      )}

      {/* Filter & Bulk Action Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari No. Ujian / Nama..."
                className="rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <select
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
            >
              <option value="ALL">Semua Kelas</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
            >
              <option value="ALL">Semua Status</option>
              <option value="Mengerjakan">Mengerjakan</option>
              <option value="Selesai">Selesai</option>
              <option value="Terkunci">Terkunci</option>
              <option value="Trouble">Trouble</option>
              <option value="Belum Mulai">Belum Mulai</option>
            </select>
          </div>

          {/* Bulk Controls: Reset, Kunci, Hapus */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 tabular-nums mr-1">
              {selectedIds.length} dipilih
            </span>
            <button
              type="button"
              onClick={() => handleResetSession(selectedIds)}
              disabled={selectedIds.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Terpilih</span>
            </button>
            <button
              type="button"
              onClick={() => handleLockToggle(selectedIds, true)}
              disabled={selectedIds.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-40"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Kunci Terpilih</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmBulkDelete(true)}
              disabled={selectedIds.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus Terpilih</span>
            </button>
          </div>
        </div>

        {/* ANBK Status Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={toggleSelectAll}
                    aria-label="Pilih semua peserta"
                    className="h-4 w-4 rounded border-slate-300"
                  />
                </th>
                <th className="px-3 py-3 w-12">No</th>
                <th className="px-3 py-3">Nomor Ujian</th>
                <th className="px-3 py-3">Nama Siswa</th>
                <th className="px-3 py-3">Kelas</th>
                <th className="px-3 py-3">Status Tes</th>
                <th className="px-3 py-3 text-right">Progress</th>
                <th className="px-3 py-3 text-right">Sisa Waktu</th>
                <th className="px-3 py-3 text-right">Nilai</th>
                <th className="px-4 py-3 text-right">Kontrol Proktor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-slate-500">
                    Tidak ada peserta monitoring yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((m, idx) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(m.id)}
                        onChange={() => toggleSelect(m.id)}
                        aria-label={`Pilih ${m.namaSiswa}`}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-800 tabular-nums">
                      {m.nomorUjian}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-slate-900">{m.namaSiswa}</div>
                      {m.catatanTrouble && (
                        <div className="text-[11px] text-slate-500">{m.catatanTrouble}</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{m.kelas}</td>
                    <td className="px-3 py-2.5 text-xs">
                      <span className={getStatusTextClass(m.status)}>{m.status}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                      {m.soalDijawab}/{m.totalSoal}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                      {m.sisaWaktuMenit} mnt
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {m.nilaiAkhir}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleResetSession([m.id])}
                          className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                          title="Reset Login / Lanjutkan Ujian"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLockToggle([m.id])}
                          className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold ${
                            m.status === 'Terkunci'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                          title={m.status === 'Terkunci' ? 'Buka Kunci' : 'Kunci Peserta'}
                        >
                          {m.status === 'Terkunci' ? (
                            <>
                              <Unlock className="h-3 w-3" />
                              <span>Buka</span>
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3" />
                              <span>Kunci</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                          title="Hapus Sesi Peserta"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Sesi Monitoring Peserta?"
        message={`Hapus sesi ujian "${deleteTarget?.namaSiswa}" (${deleteTarget?.nomorUjian}) dari monitoring?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteTarget) {
            onChangeSessions(sessions.filter((s) => s.id !== deleteTarget.id));
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={confirmBulkDelete}
        title="Hapus Peserta Monitoring Terpilih?"
        message={`Hapus ${selectedIds.length} sesi peserta terpilih dari tabel monitoring ujian?`}
        confirmLabel="Hapus Terpilih"
        onConfirm={() => {
          onChangeSessions(sessions.filter((s) => !selectedIds.includes(s.id)));
          setSelectedIds([]);
          setConfirmBulkDelete(false);
        }}
        onCancel={() => setConfirmBulkDelete(false)}
      />
    </div>
  );
};
