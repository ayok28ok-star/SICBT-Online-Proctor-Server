import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FileSpreadsheet, RefreshCw } from 'lucide-react';
import { ActiveMenu, ProctorState } from '../types/sicbt';

interface DashboardViewProps {
  state: ProctorState;
  onNavigate: (menu: ActiveMenu) => void;
  onSyncSpreadsheet: () => void;
  isSyncing: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onSyncSpreadsheet,
  isSyncing,
}) => {
  const [chartMode, setChartMode] = useState<'kelas' | 'peserta'>('kelas');

  const uniqueClasses = useMemo(() => {
    const set = new Set(state.students.map((s) => s.kelas.trim()).filter(Boolean));
    return Array.from(set).sort();
  }, [state.students]);

  const activeExam = useMemo(() => {
    return (
      state.examSchedules.find((e) => e.id === state.activeExamId) ||
      state.examSchedules.find((e) => e.status === 'Aktif') ||
      state.examSchedules[0]
    );
  }, [state.examSchedules, state.activeExamId]);

  const completedOrActiveSessions = useMemo(
    () => state.monitoring.filter((m) => m.status !== 'Belum Mulai'),
    [state.monitoring]
  );

  const avgScore = useMemo(() => {
    if (completedOrActiveSessions.length === 0) return 0;
    const sum = completedOrActiveSessions.reduce((acc, m) => acc + Number(m.nilaiAkhir || 0), 0);
    return Number((sum / completedOrActiveSessions.length).toFixed(1));
  }, [completedOrActiveSessions]);

  const classChartData = useMemo(() => {
    const grouped = new Map<string, { total: number; count: number }>();
    for (const m of state.monitoring) {
      if (m.status === 'Belum Mulai') continue;
      const cls = m.kelas || 'Tanpa Kelas';
      const entry = grouped.get(cls) || { total: 0, count: 0 };
      entry.total += Number(m.nilaiAkhir || 0);
      entry.count += 1;
      grouped.set(cls, entry);
    }
    return Array.from(grouped.entries()).map(([kelas, val]) => ({
      label: kelas,
      rataRata: Number((val.total / val.count).toFixed(1)),
      info: `${val.count} peserta`,
    }));
  }, [state.monitoring]);

  const studentChartData = useMemo(() => {
    return state.monitoring
      .filter((m) => m.status !== 'Belum Mulai')
      .map((m) => ({
        label: m.namaSiswa.split(' ').slice(0, 2).join(' '),
        rataRata: Number(m.nilaiAkhir || 0),
        info: m.kelas,
      }));
  }, [state.monitoring]);

  const chartData = chartMode === 'kelas' ? classChartData : studentChartData;
  const kkm = state.bankConfig.kkm || 75;

  const statusCounts = useMemo(() => {
    return {
      mengerjakan: state.monitoring.filter((m) => m.status === 'Mengerjakan').length,
      selesai: state.monitoring.filter((m) => m.status === 'Selesai').length,
      trouble: state.monitoring.filter((m) => m.status === 'Trouble' || m.status === 'Terkunci').length,
    };
  }, [state.monitoring]);

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Server Proktor
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {state.school.namaSekolah} <span aria-hidden="true">·</span> Tahun Pelajaran 2026/2027{' '}
            <span aria-hidden="true">·</span> KKM {kkm}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('monitoring')}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Buka Monitoring ANBK
          </button>
          <button
            type="button"
            onClick={
              state.spreadsheet.appsScriptUrl
                ? onSyncSpreadsheet
                : () => onNavigate('integrasi-spreadsheet')
            }
            disabled={isSyncing}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>
              {state.spreadsheet.appsScriptUrl
                ? 'Sinkronkan Rekap ke Sheet'
                : 'Atur Integrasi Spreadsheet'}
            </span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Jumlah Peserta Ujian</div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {state.students.length}
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums">
            {statusCounts.mengerjakan} mengerjakan <span aria-hidden="true">·</span>{' '}
            {statusCounts.selesai} selesai
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Jumlah Kelas</div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {uniqueClasses.length}
          </div>
          <div className="mt-2 truncate text-xs text-slate-600">
            {uniqueClasses.length > 0 ? uniqueClasses.join(', ') : 'Belum ada kelas terdaftar'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Status Ujian Aktif</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tracking-tight ${
                activeExam?.status === 'Aktif'
                  ? 'text-emerald-700'
                  : activeExam?.status === 'Terjadwal'
                  ? 'text-amber-700'
                  : 'text-slate-700'
              }`}
            >
              {activeExam ? activeExam.status : 'Belum Diatur'}
            </span>
            {activeExam?.tokenSoal && (
              <span className="font-mono text-sm font-semibold text-blue-700">
                Token: {activeExam.tokenSoal}
              </span>
            )}
          </div>
          <div className="mt-2 truncate text-xs text-slate-600">
            {activeExam
              ? `${activeExam.mataPelajaran} · ${activeExam.waktuAwal}–${activeExam.waktuAkhir}`
              : 'Atur jadwal pada menu Setting Ujian'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Rata-Rata Nilai Peserta</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {avgScore}
            </span>
            <span
              className={`text-xs font-semibold ${
                avgScore >= kkm ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {avgScore >= kkm ? 'Di atas KKM' : 'Di bawah KKM'}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-600 tabular-nums">
            {statusCounts.trouble} peserta trouble/terkunci
          </div>
        </div>
      </div>

      {/* Average Score Chart + Integration Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Grafik Nilai Rata-Rata Peserta
              </h2>
              <p className="text-xs text-slate-500">
                Perbandingan capaian nilai terhadap KKM ({kkm}) secara otomatis
              </p>
            </div>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setChartMode('kelas')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  chartMode === 'kelas'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Rata-Rata per Kelas
              </button>
              <button
                type="button"
                onClick={() => setChartMode('peserta')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  chartMode === 'peserta'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Nilai per Peserta
              </button>
            </div>
          </div>

          <div className="mt-6 h-72 w-full">
            {chartData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center p-6">
                <p className="text-sm font-medium text-slate-700">
                  Belum ada data nilai peserta yang aktif
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tambahkan sesi peserta di menu Monitoring Ujian untuk melihat grafik nilai.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}`, 'Nilai']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine
                    y={kkm}
                    stroke="#d97706"
                    strokeDasharray="4 4"
                    label={{ value: `KKM ${kkm}`, position: 'insideTopRight', fill: '#b45309', fontSize: 11 }}
                  />
                  <Bar dataKey="rataRata" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Spreadsheet & Exam Summary Panel */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Integrasi Spreadsheet
              </h2>
            </div>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Kirim data siswa, guru, bank soal, daftar hadir, berita acara, dan rekap nilai otomatis ke Google Spreadsheet melalui Google Apps Script.
            </p>

            <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Status Koneksi</dt>
                <dd
                  className={`font-medium ${
                    state.spreadsheet.lastSyncStatus === 'success'
                      ? 'text-emerald-700'
                      : state.spreadsheet.lastSyncStatus === 'error'
                      ? 'text-red-700'
                      : 'text-slate-700'
                  }`}
                >
                  {state.spreadsheet.appsScriptUrl ? 'Web App Terkonfigurasi' : 'Belum Terhubung'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Auto-Sync</dt>
                <dd className="font-medium text-slate-900">
                  {state.spreadsheet.autoSync ? 'Aktif' : 'Manual'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Bank Soal</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {state.questions.length} butir ({state.bankConfig.jenisUjian})
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">Daftar Hadir</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {state.attendances.length} catatan
                </dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('integrasi-spreadsheet')}
            className="mt-6 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100"
          >
            Kelola Script &amp; Spreadsheet
          </button>
        </div>
      </div>

      {/* Automatic Score Recap Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Rekap Nilai Peserta Otomatis
            </h2>
            <p className="text-xs text-slate-500">
              Terhitung dari bobot PG ({state.bankConfig.bobotPG}%), PG Kompleks ({state.bankConfig.bobotPGK}%), dan Uraian ({state.bankConfig.bobotEssay}%)
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            Total {state.monitoring.length} peserta
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">No</th>
                <th className="px-4 py-3">Nomor Ujian</th>
                <th className="px-4 py-3">Nama Siswa</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3 text-right">PG</th>
                <th className="px-4 py-3 text-right">PGK</th>
                <th className="px-4 py-3 text-right">Uraian</th>
                <th className="px-4 py-3 text-right">Nilai Akhir</th>
                <th className="px-4 py-3">Keterangan KKM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.monitoring.map((m, idx) => {
                const tuntas = m.nilaiAkhir >= kkm;
                return (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-700 tabular-nums">
                      {m.nomorUjian}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{m.namaSiswa}</td>
                    <td className="px-4 py-2.5 text-slate-600">{m.kelas}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {m.nilaiPG}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {m.nilaiPGK}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {m.nilaiEssay}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {m.nilaiAkhir}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-semibold">
                      {m.status === 'Belum Mulai' ? (
                        <span className="text-slate-400">Belum Ujian</span>
                      ) : tuntas ? (
                        <span className="text-emerald-700">Tuntas</span>
                      ) : (
                        <span className="text-red-700">Remedial</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
