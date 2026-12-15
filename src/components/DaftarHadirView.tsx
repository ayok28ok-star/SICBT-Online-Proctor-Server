import React, { useMemo, useState } from 'react';
import { Eye, FileDown, Plus, Printer, Trash2, Users, X } from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceStatus,
  SchoolSettings,
  Student,
  Teacher,
} from '../types/sicbt';
import { generateDaftarHadirPdf } from '../utils/pdfGenerator';
import { ConfirmDialog } from './ConfirmDialog';

interface DaftarHadirViewProps {
  school: SchoolSettings;
  students: Student[];
  teachers: Teacher[];
  attendances: AttendanceRecord[];
  onChangeAttendances: (next: AttendanceRecord[]) => void;
}

export const DaftarHadirView: React.FC<DaftarHadirViewProps> = ({
  school,
  students,
  teachers,
  attendances,
  onChangeAttendances,
}) => {
  const [hariTanggal, setHariTanggal] = useState('Senin, 15 Desember 2026');
  const [mataPelajaran, setMataPelajaran] = useState(teachers[0]?.mataPelajaran || 'Matematika Wajib');
  const [kelas, setKelas] = useState(students[0]?.kelas || 'XII IPA 1');
  const [namaSiswa, setNamaSiswa] = useState('');
  const [nomorUjian, setNomorUjian] = useState('');
  const [statusKehadiran, setStatusKehadiran] = useState<AttendanceStatus>('Hadir');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [notice, setNotice] = useState('');

  const classOptions = useMemo(() => {
    const set = new Set(students.map((s) => s.kelas.trim()).filter(Boolean));
    attendances.forEach((a) => set.add(a.kelas));
    return Array.from(set).sort();
  }, [students, attendances]);

  const subjectOptions = useMemo(() => {
    const set = new Set(teachers.map((t) => t.mataPelajaran).filter(Boolean));
    attendances.forEach((a) => set.add(a.mataPelajaran));
    return Array.from(set);
  }, [teachers, attendances]);

  const studentsInClass = useMemo(
    () => students.filter((s) => !kelas || s.kelas === kelas),
    [students, kelas]
  );

  const handleSelectStudent = (name: string) => {
    setNamaSiswa(name);
    const found = students.find((s) => s.namaSiswa === name);
    if (found) {
      setNomorUjian(found.nomorUjian);
      setKelas(found.kelas);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hariTanggal.trim() || !mataPelajaran.trim() || !kelas.trim() || !namaSiswa.trim()) {
      setNotice('Lengkapi hari/tanggal, mata pelajaran, kelas, dan nama siswa.');
      return;
    }
    const created: AttendanceRecord = {
      id: `att-${Date.now()}`,
      hariTanggal: hariTanggal.trim(),
      mataPelajaran: mataPelajaran.trim(),
      kelas: kelas.trim(),
      nomorUjian: nomorUjian.trim() || '-',
      namaSiswa: namaSiswa.trim(),
      statusKehadiran,
    };
    onChangeAttendances([...attendances, created]);
    setNamaSiswa('');
    setNomorUjian('');
    setNotice(`Kehadiran "${created.namaSiswa}" (${created.statusKehadiran}) ditambahkan.`);
  };

  const handleFillClass = () => {
    const targetStudents = students.filter((s) => s.kelas === kelas);
    if (targetStudents.length === 0) {
      setNotice(`Tidak ada siswa pada kelas "${kelas}".`);
      return;
    }
    const existingNames = new Set(
      attendances.filter((a) => a.kelas === kelas && a.mataPelajaran === mataPelajaran).map((a) => a.namaSiswa)
    );
    const additions: AttendanceRecord[] = targetStudents
      .filter((s) => !existingNames.has(s.namaSiswa))
      .map((s, idx) => ({
        id: `att-batch-${Date.now()}-${idx}`,
        hariTanggal: hariTanggal.trim(),
        mataPelajaran: mataPelajaran.trim(),
        kelas: s.kelas,
        nomorUjian: s.nomorUjian,
        namaSiswa: s.namaSiswa,
        statusKehadiran: 'Hadir',
      }));
    if (additions.length === 0) {
      setNotice(`Seluruh siswa kelas ${kelas} sudah tercatat pada daftar hadir.`);
      return;
    }
    onChangeAttendances([...attendances, ...additions]);
    setNotice(`${additions.length} siswa kelas ${kelas} ditambahkan ke daftar hadir.`);
  };

  const handlePrintPdf = () => {
    generateDaftarHadirPdf({
      school,
      records: attendances,
      hariTanggal,
      mataPelajaran,
      kelas,
    });
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Daftar Hadir Siswa</h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola presensi peserta ujian, pratinjau dokumen cetak, dan unduh format PDF resmi berkop sekolah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Eye className="h-4 w-4" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            disabled={attendances.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40 whitespace-nowrap"
          >
            <FileDown className="h-4 w-4" />
            <span>Cetak PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            disabled={attendances.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40 whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            <span>Hapus Semua Data</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="no-print rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-800">
          {notice}
        </div>
      )}

      {/* Attendance Form */}
      <form
        onSubmit={handleAdd}
        className="no-print rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">Input Daftar Hadir Peserta</h2>
          <button
            type="button"
            onClick={handleFillClass}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Users className="h-3.5 w-3.5" />
            <span>Isi Otomatis Satu Kelas ({kelas})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs font-medium text-slate-700">Hari dan Tanggal Ujian</label>
            <input
              type="text"
              value={hariTanggal}
              onChange={(e) => setHariTanggal(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Mata Pelajaran</label>
            <input
              list="hadir-mapel-list"
              value={mataPelajaran}
              onChange={(e) => setMataPelajaran(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <datalist id="hadir-mapel-list">
              {subjectOptions.map((sub) => (
                <option key={sub} value={sub} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Kelas</label>
            <input
              list="hadir-kelas-list"
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <datalist id="hadir-kelas-list">
              {classOptions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Nama Siswa</label>
            <input
              list="hadir-siswa-list"
              value={namaSiswa}
              onChange={(e) => handleSelectStudent(e.target.value)}
              placeholder="Pilih atau ketik nama"
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <datalist id="hadir-siswa-list">
              {studentsInClass.map((s) => (
                <option key={s.id} value={s.namaSiswa} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Status Kehadiran</label>
            <select
              value={statusKehadiran}
              onChange={(e) => setStatusKehadiran(e.target.value as AttendanceStatus)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="Hadir">Hadir</option>
              <option value="Izin">Izin</option>
              <option value="Sakit">Sakit</option>
              <option value="Alfa">Alfa</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Kehadiran</span>
          </button>
        </div>
      </form>

      {/* Attendance Table */}
      <div className="no-print rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Rekap Daftar Hadir Tercatat</h2>
          <span className="text-xs text-slate-500 tabular-nums">{attendances.length} peserta</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 w-12">No</th>
                <th className="px-4 py-3">Hari &amp; Tanggal</th>
                <th className="px-4 py-3">Mata Pelajaran</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Nama Siswa</th>
                <th className="px-4 py-3">Status Kehadiran</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendances.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    Belum ada daftar hadir siswa. Gunakan formulir di atas untuk mengisi kehadiran.
                  </td>
                </tr>
              ) : (
                attendances.map((a, idx) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="px-4 py-2.5 text-slate-700">{a.hariTanggal}</td>
                    <td className="px-4 py-2.5 text-slate-800">{a.mataPelajaran}</td>
                    <td className="px-4 py-2.5 text-slate-700">{a.kelas}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{a.namaSiswa}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={a.statusKehadiran}
                        onChange={(e) =>
                          onChangeAttendances(
                            attendances.map((row) =>
                              row.id === a.id
                                ? { ...row, statusKehadiran: e.target.value as AttendanceStatus }
                                : row
                            )
                          )
                        }
                        className={`rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold ${
                          a.statusKehadiran === 'Hadir'
                            ? 'text-emerald-700'
                            : a.statusKehadiran === 'Alfa'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        <option value="Hadir">Hadir</option>
                        <option value="Izin">Izin</option>
                        <option value="Sakit">Sakit</option>
                        <option value="Alfa">Alfa</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeAttendances(attendances.filter((row) => row.id !== a.id))
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview Modal (Printable A4 Document) */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="w-full max-w-4xl rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-3.5">
              <div className="text-sm font-semibold text-slate-900">
                Preview Dokumen Daftar Hadir (Format A4)
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Unduh PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* A4 Sheet Content */}
            <div className="print-only-sheet max-h-[75vh] overflow-y-auto p-8 text-slate-900 bg-white">
              {/* Kop Sekolah */}
              <div className="flex items-center gap-4 border-b-4 border-double border-slate-900 pb-4">
                {school.logoDataUrl && (
                  <img
                    src={school.logoDataUrl}
                    alt={school.namaSekolah}
                    className="h-16 w-16 object-contain shrink-0"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div className="flex-1 text-center">
                  <div className="text-lg font-bold uppercase tracking-wide">
                    {school.namaSekolah}
                  </div>
                  <div className="text-xs text-slate-700">
                    NPSN: {school.npsn} · Akreditasi: {school.akreditasi} · Telp: {school.telepon || '-'}
                  </div>
                  <div className="text-xs text-slate-700">
                    {school.alamat}
                    {school.kabupatenKota ? `, ${school.kabupatenKota}` : ''}
                  </div>
                </div>
              </div>

              <h3 className="mt-5 text-center text-sm font-bold uppercase">
                Daftar Hadir Peserta Ujian (SICBT-Online)
              </h3>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div>Hari / Tanggal : {hariTanggal}</div>
                <div>Kelas : {kelas}</div>
                <div>Mata Pelajaran : {mataPelajaran}</div>
                <div>Jumlah Peserta : {attendances.length} siswa</div>
              </div>

              <table className="mt-4 w-full border-collapse border border-slate-800 text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-800 px-2 py-1.5 w-10">No</th>
                    <th className="border border-slate-800 px-2 py-1.5">Nomor Ujian</th>
                    <th className="border border-slate-800 px-2 py-1.5">Nama Siswa</th>
                    <th className="border border-slate-800 px-2 py-1.5">Kelas</th>
                    <th className="border border-slate-800 px-2 py-1.5">Status</th>
                    <th className="border border-slate-800 px-2 py-1.5 w-40">Tanda Tangan</th>
                  </tr>
                </thead>
                <tbody>
                  {attendances.map((a, idx) => (
                    <tr key={a.id}>
                      <td className="border border-slate-800 px-2 py-2 text-center tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-800 px-2 py-2 font-mono">
                        {a.nomorUjian}
                      </td>
                      <td className="border border-slate-800 px-2 py-2">{a.namaSiswa}</td>
                      <td className="border border-slate-800 px-2 py-2 text-center">{a.kelas}</td>
                      <td className="border border-slate-800 px-2 py-2 text-center">
                        {a.statusKehadiran}
                      </td>
                      <td
                        className={`border border-slate-800 px-2 py-2 text-slate-500 ${
                          idx % 2 === 1 ? 'text-right' : 'text-left'
                        }`}
                      >
                        {idx + 1}. ................
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-8 grid grid-cols-3 gap-6 text-center text-xs">
                <div>
                  <div>Pengawas Ruang,</div>
                  <div className="h-16" />
                  <div className="font-semibold underline underline-offset-4">
                    {school.pengawasDefault || '...........................'}
                  </div>
                </div>
                <div>
                  <div>Kepala Sekolah,</div>
                  <div className="h-16" />
                  <div className="font-semibold underline underline-offset-4">
                    {school.namaKepalaSekolah || '...........................'}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600">
                    NIP. {school.nipKepalaSekolah || '-'}
                  </div>
                </div>
                <div>
                  <div>Proktor Ujian,</div>
                  <div className="h-16" />
                  <div className="font-semibold underline underline-offset-4">
                    {school.proktorUtama || '...........................'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearAll}
        title="Hapus Semua Daftar Hadir?"
        message={`Seluruh ${attendances.length} catatan daftar hadir akan dihapus.`}
        confirmLabel="Hapus Semua"
        onConfirm={() => {
          onChangeAttendances([]);
          setConfirmClearAll(false);
        }}
        onCancel={() => setConfirmClearAll(false)}
      />
    </div>
  );
};
