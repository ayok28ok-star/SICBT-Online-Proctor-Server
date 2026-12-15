import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { ExamSchedule, ExamStatus, Teacher } from '../types/sicbt';
import { ConfirmDialog } from './ConfirmDialog';
import {
  formatTokenCountdown,
  generateExamToken,
  getTokenRemainingSeconds,
  TOKEN_RELEASE_INTERVAL_MINUTES,
} from '../utils/tokenUtils';

interface SettingUjianViewProps {
  schedules: ExamSchedule[];
  activeExamId: string;
  teachers: Teacher[];
  onChangeSchedules: (nextSchedules: ExamSchedule[], nextActiveId: string) => void;
}

export const SettingUjianView: React.FC<SettingUjianViewProps> = ({
  schedules,
  activeExamId,
  teachers,
  onChangeSchedules,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [hariTanggal, setHariTanggal] = useState('Senin, 15 Desember 2026');
  const [mataPelajaran, setMataPelajaran] = useState(teachers[0]?.mataPelajaran || 'Matematika Wajib');
  const [waktuAwal, setWaktuAwal] = useState('07:30');
  const [waktuAkhir, setWaktuAkhir] = useState('09:30');
  const [status, setStatus] = useState<ExamStatus>('Aktif');
  const [sesi, setSesi] = useState('Sesi 1 · Lab Komputer 1');
  const [tokenSoal, setTokenSoal] = useState(() => generateExamToken());
  const [deleteTarget, setDeleteTarget] = useState<ExamSchedule | null>(null);
  const [savedNotice, setSavedNotice] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const subjectOptions = useMemo(() => {
    const set = new Set(teachers.map((t) => t.mataPelajaran).filter(Boolean));
    schedules.forEach((s) => set.add(s.mataPelajaran));
    return Array.from(set);
  }, [teachers, schedules]);

  const activeExam = useMemo(
    () => schedules.find((s) => s.id === activeExamId) || schedules[0],
    [schedules, activeExamId]
  );

  const remainingSeconds = useMemo(() => {
    void tick;
    if (!activeExam) return TOKEN_RELEASE_INTERVAL_MINUTES * 60;
    return getTokenRemainingSeconds(
      activeExam.tokenReleasedAt,
      activeExam.tokenIntervalMinutes || TOKEN_RELEASE_INTERVAL_MINUTES
    );
  }, [activeExam, tick]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hariTanggal.trim() || !mataPelajaran.trim()) return;
    const nowIso = new Date().toISOString();

    if (editingId) {
      const updated = schedules.map((item) =>
        item.id === editingId
          ? {
              ...item,
              hariTanggal: hariTanggal.trim(),
              mataPelajaran: mataPelajaran.trim(),
              waktuAwal,
              waktuAkhir,
              status,
              sesi: sesi.trim(),
              tokenSoal: tokenSoal.trim().toUpperCase(),
              tokenIntervalMinutes: TOKEN_RELEASE_INTERVAL_MINUTES,
              tokenReleasedAt:
                item.tokenSoal !== tokenSoal.trim().toUpperCase() ? nowIso : item.tokenReleasedAt || nowIso,
            }
          : item
      );
      onChangeSchedules(updated, status === 'Aktif' ? editingId : activeExamId);
      setEditingId(null);
      setSavedNotice('Pengaturan ujian dan jadwal rilis token 15 menit berhasil diperbarui.');
    } else {
      const newId = `exam-${Date.now()}`;
      const newItem: ExamSchedule = {
        id: newId,
        hariTanggal: hariTanggal.trim(),
        mataPelajaran: mataPelajaran.trim(),
        waktuAwal,
        waktuAkhir,
        status,
        sesi: sesi.trim(),
        tokenSoal: tokenSoal.trim().toUpperCase(),
        tokenIntervalMinutes: TOKEN_RELEASE_INTERVAL_MINUTES,
        tokenReleasedAt: nowIso,
      };
      const updated = [newItem, ...schedules];
      onChangeSchedules(updated, status === 'Aktif' ? newId : activeExamId || newId);
      setSavedNotice('Jadwal ujian dan token soal berhasil disimpan.');
    }
  };

  const handleLoadEdit = (item: ExamSchedule) => {
    setEditingId(item.id);
    setHariTanggal(item.hariTanggal);
    setMataPelajaran(item.mataPelajaran);
    setWaktuAwal(item.waktuAwal);
    setWaktuAkhir(item.waktuAkhir);
    setStatus(item.status);
    setSesi(item.sesi);
    setTokenSoal(item.tokenSoal);
  };

  const handleActivate = (item: ExamSchedule) => {
    const nowIso = new Date().toISOString();
    const updated = schedules.map((s) =>
      s.id === item.id
        ? {
            ...s,
            status: 'Aktif' as ExamStatus,
            tokenIntervalMinutes: TOKEN_RELEASE_INTERVAL_MINUTES,
            tokenReleasedAt: nowIso,
          }
        : s.status === 'Aktif'
        ? { ...s, status: 'Selesai' as ExamStatus }
        : s
    );
    onChangeSchedules(updated, item.id);
    setSavedNotice(`Ujian "${item.mataPelajaran}" diaktifkan dengan rilis token interval 15 menit.`);
  };

  const handleRefreshActiveToken = () => {
    if (!activeExam) return;
    const nextToken = generateExamToken();
    const nowIso = new Date().toISOString();
    const updated = schedules.map((s) =>
      s.id === activeExam.id
        ? {
            ...s,
            tokenSoal: nextToken,
            tokenIntervalMinutes: TOKEN_RELEASE_INTERVAL_MINUTES,
            tokenReleasedAt: nowIso,
          }
        : s
    );
    onChangeSchedules(updated, activeExam.id);
    setSavedNotice(`Token Soal baru (${nextToken}) dirilis. Rilis otomatis berikutnya dalam 15 menit.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Setting Ujian &amp; Token</h1>
        <p className="mt-1 text-sm text-slate-600">
          Atur hari pelaksanaan, mata pelajaran, rentang waktu ujian, serta rilis Token Soal otomatis dengan interval 15 menit.
        </p>
      </div>

      {/* Active Token Banner (15-Minute Auto-Release Interval) */}
      {activeExam && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Token Soal Aktif · {activeExam.mataPelajaran}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-4">
              <span className="font-mono text-3xl font-bold tracking-widest text-blue-700 tabular-nums">
                {activeExam.tokenSoal}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  Rilis berikutnya ({activeExam.tokenIntervalMinutes || TOKEN_RELEASE_INTERVAL_MINUTES} mnt):{' '}
                  <strong className="font-mono">{formatTokenCountdown(remainingSeconds)}</strong>
                </span>
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-600">
              {activeExam.hariTanggal} · {activeExam.waktuAwal}–{activeExam.waktuAkhir} · Pembaruan token otomatis setiap 15 menit
            </div>
          </div>
          <button
            type="button"
            onClick={handleRefreshActiveToken}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Rilis Token Baru</span>
          </button>
        </div>
      )}

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Setting Form */}
      <form onSubmit={handleSave} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Jadwal & Token Ujian' : 'Buat / Tambah Pengaturan Ujian'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Hari dan Tanggal Pelaksanaan</label>
            <input
              type="text"
              value={hariTanggal}
              onChange={(e) => setHariTanggal(e.target.value)}
              placeholder="Senin, 15 Desember 2026"
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Mata Pelajaran</label>
            <input
              list="mapel-ujian-options"
              value={mataPelajaran}
              onChange={(e) => setMataPelajaran(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <datalist id="mapel-ujian-options">
              {subjectOptions.map((sub) => (
                <option key={sub} value={sub} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Waktu Awal</label>
            <input
              type="time"
              value={waktuAwal}
              onChange={(e) => setWaktuAwal(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Waktu Akhir</label>
            <input
              type="time"
              value={waktuAkhir}
              onChange={(e) => setWaktuAkhir(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Status Ujian</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ExamStatus)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="Aktif">Aktif</option>
              <option value="Terjadwal">Terjadwal</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Sesi / Ruang</label>
            <input
              type="text"
              value={sesi}
              onChange={(e) => setSesi(e.target.value)}
              placeholder="Sesi 1 · Lab Komputer 1"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Token Soal</label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={tokenSoal}
                onChange={(e) => setTokenSoal(e.target.value.toUpperCase())}
                maxLength={8}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm font-bold uppercase tracking-wider focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setTokenSoal(generateExamToken())}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                Acak
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Interval Rilis Token</label>
            <input
              type="text"
              value="Otomatis setiap 15 menit"
              readOnly
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>{editingId ? 'Simpan Perubahan' : 'Simpan Pengaturan Ujian'}</span>
          </button>
        </div>
      </form>

      {/* Schedule Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Daftar Jadwal &amp; Token Ujian</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Hari &amp; Tanggal</th>
                <th className="px-4 py-3">Mata Pelajaran</th>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Token Soal</th>
                <th className="px-4 py-3">Interval Rilis</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schedules.map((sch) => (
                <tr key={sch.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-800">{sch.hariTanggal}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{sch.mataPelajaran}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                    {sch.waktuAwal} – {sch.waktuAkhir}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-blue-700">{sch.tokenSoal}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                    {sch.tokenIntervalMinutes || TOKEN_RELEASE_INTERVAL_MINUTES} Menit
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    <span
                      className={
                        sch.status === 'Aktif'
                          ? 'text-emerald-700'
                          : sch.status === 'Terjadwal'
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }
                    >
                      {sch.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {sch.status !== 'Aktif' && (
                        <button
                          type="button"
                          onClick={() => handleActivate(sch)}
                          className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                        >
                          Aktifkan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleLoadEdit(sch)}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(sch)}
                        className="rounded-md border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                        aria-label="Hapus jadwal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Jadwal Ujian?"
        message={`Hapus jadwal "${deleteTarget?.mataPelajaran}" (${deleteTarget?.hariTanggal})?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteTarget) {
            const next = schedules.filter((s) => s.id !== deleteTarget.id);
            onChangeSchedules(next, next[0]?.id || '');
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
