import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit2,
  Eye,
  FileDown,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import {
  BeritaAcaraRecord,
  ExamSchedule,
  SchoolSettings,
  Student,
  Teacher,
} from '../types/sicbt';
import { generateBeritaAcaraPdf } from '../utils/pdfGenerator';
import { ConfirmDialog } from './ConfirmDialog';

interface BeritaAcaraViewProps {
  school: SchoolSettings;
  students: Student[];
  teachers: Teacher[];
  examSchedules?: ExamSchedule[];
  beritaAcaraList: BeritaAcaraRecord[];
  onChangeBeritaAcara: (next: BeritaAcaraRecord[]) => void;
}

export const BeritaAcaraView: React.FC<BeritaAcaraViewProps> = ({
  school,
  students,
  teachers,
  examSchedules = [],
  beritaAcaraList,
  onChangeBeritaAcara,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [hariTanggal, setHariTanggal] = useState('Senin, 15 Desember 2026');
  const [mataPelajaran, setMataPelajaran] = useState(
    teachers[0]?.mataPelajaran || 'Matematika Wajib'
  );
  const [kelas, setKelas] = useState(students[0]?.kelas || 'XII IPA 1');
  const [jumlahPeserta, setJumlahPeserta] = useState(students.length || 0);
  const [jumlahHadir, setJumlahHadir] = useState(students.length || 0);
  const [jumlahTidakHadir, setJumlahTidakHadir] = useState(0);
  const [catatanPenting, setCatatanPenting] = useState(
    'Pelaksanaan ujian berjalan tertib, aman, dan sesuai jadwal.'
  );
  const [notice, setNotice] = useState('');
  const [previewRecord, setPreviewRecord] = useState<BeritaAcaraRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BeritaAcaraRecord | null>(null);

  const subjectOptions = useMemo(
    () => Array.from(new Set(teachers.map((t) => t.mataPelajaran).filter(Boolean))),
    [teachers]
  );

  const classOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.kelas).filter(Boolean))).sort(),
    [students]
  );

  const getWaktuPelaksanaan = (mapel: string) => {
    const matched =
      examSchedules.find((s) => s.mataPelajaran.toLowerCase() === mapel.toLowerCase()) ||
      examSchedules.find((s) => s.status === 'Aktif') ||
      examSchedules[0];
    return matched ? `${matched.waktuAwal} - ${matched.waktuAkhir} WIB` : '07:30 - 09:30 WIB';
  };

  const resetForm = () => {
    setEditingId(null);
    setHariTanggal('Senin, 15 Desember 2026');
    setMataPelajaran(teachers[0]?.mataPelajaran || 'Matematika Wajib');
    setKelas(students[0]?.kelas || 'XII IPA 1');
    setJumlahPeserta(students.length || 0);
    setJumlahHadir(students.length || 0);
    setJumlahTidakHadir(0);
    setCatatanPenting('Pelaksanaan ujian berjalan tertib, aman, dan sesuai jadwal.');
  };

  const handleEdit = (record: BeritaAcaraRecord) => {
    setEditingId(record.id);
    setHariTanggal(record.hariTanggal);
    setMataPelajaran(record.mataPelajaran);
    setKelas(record.kelas);
    setJumlahPeserta(record.jumlahPeserta);
    setJumlahHadir(record.jumlahHadir);
    setJumlahTidakHadir(record.jumlahTidakHadir);
    setCatatanPenting(record.catatanPenting);
    setNotice('');
  };

  const buildDraftRecord = (): BeritaAcaraRecord => ({
    id: editingId || 'preview',
    hariTanggal: hariTanggal.trim(),
    mataPelajaran: mataPelajaran.trim(),
    kelas: kelas.trim(),
    jumlahPeserta: Number(jumlahPeserta) || 0,
    jumlahHadir: Number(jumlahHadir) || 0,
    jumlahTidakHadir: Number(jumlahTidakHadir) || 0,
    catatanPenting: catatanPenting.trim(),
    createdAt: new Date().toISOString(),
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      const updated = beritaAcaraList.map((item) =>
        item.id === editingId
          ? {
              ...item,
              hariTanggal: hariTanggal.trim(),
              mataPelajaran: mataPelajaran.trim(),
              kelas: kelas.trim(),
              jumlahPeserta: Number(jumlahPeserta) || 0,
              jumlahHadir: Number(jumlahHadir) || 0,
              jumlahTidakHadir: Number(jumlahTidakHadir) || 0,
              catatanPenting: catatanPenting.trim(),
            }
          : item
      );
      onChangeBeritaAcara(updated);
      setNotice('Berita Acara berhasil diperbarui.');
      resetForm();
    } else {
      const created: BeritaAcaraRecord = {
        ...buildDraftRecord(),
        id: `ba-${Date.now()}`,
      };
      onChangeBeritaAcara([created, ...beritaAcaraList]);
      setNotice('Berita Acara berhasil disimpan dan ditambahkan ke daftar tabel.');
      resetForm();
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Berita Acara Ujian</h1>
        <p className="mt-1 text-sm text-slate-600">
          Catat laporan resmi pelaksanaan ujian dan catatan kejadian penting selama ujian berlangsung.
        </p>
      </div>

      {notice && (
        <div className="no-print flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice('')} className="p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Berita Acara Form */}
      <form
        onSubmit={handleSave}
        className="no-print rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Data Berita Acara' : 'Formulir Berita Acara Ujian'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">Hari dan Tanggal</label>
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
              list="ba-mapel-list"
              value={mataPelajaran}
              onChange={(e) => setMataPelajaran(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <datalist id="ba-mapel-list">
              {subjectOptions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Kelas</label>
            <input
              list="ba-kelas-list"
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <datalist id="ba-kelas-list">
              {classOptions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Jumlah Peserta Total</label>
            <input
              type="number"
              min={0}
              value={jumlahPeserta}
              onChange={(e) => {
                const total = Number(e.target.value) || 0;
                setJumlahPeserta(total);
                setJumlahTidakHadir(Math.max(0, total - jumlahHadir));
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Jumlah Hadir</label>
            <input
              type="number"
              min={0}
              value={jumlahHadir}
              onChange={(e) => {
                const hadir = Number(e.target.value) || 0;
                setJumlahHadir(hadir);
                setJumlahTidakHadir(Math.max(0, jumlahPeserta - hadir));
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Jumlah Tidak Hadir</label>
            <input
              type="number"
              min={0}
              value={jumlahTidakHadir}
              onChange={(e) => setJumlahTidakHadir(Number(e.target.value) || 0)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Catatan Penting Selama Ujian
          </label>
          <textarea
            rows={3}
            value={catatanPenting}
            onChange={(e) => setCatatanPenting(e.target.value)}
            placeholder="Tuliskan kejadian khusus, kendala perangkat/jaringan, atau keterangan peserta tidak hadir..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setPreviewRecord(buildDraftRecord())}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Eye className="h-4 w-4" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() =>
              generateBeritaAcaraPdf({
                school,
                record: buildDraftRecord(),
                waktuPelaksanaan: getWaktuPelaksanaan(mataPelajaran),
              })
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileDown className="h-4 w-4" />
            <span>Cetak PDF</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>{editingId ? 'Simpan Perubahan' : 'Simpan Berita Acara'}</span>
          </button>
        </div>
      </form>

      {/* Berita Acara Table List */}
      <div className="no-print rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Daftar Berita Acara Ujian</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {beritaAcaraList.length} berita acara tersimpan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 w-12">No</th>
                <th className="px-4 py-3">Hari &amp; Tanggal</th>
                <th className="px-4 py-3">Mata Pelajaran</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3 text-right">Peserta (Hadir/Total)</th>
                <th className="px-4 py-3">Catatan Penting</th>
                <th className="px-4 py-3 text-right w-72">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {beritaAcaraList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    Belum ada data berita acara tersimpan. Isi formulir di atas lalu klik Simpan Berita Acara.
                  </td>
                </tr>
              ) : (
                beritaAcaraList.map((ba, idx) => (
                  <tr key={ba.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{ba.hariTanggal}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{ba.mataPelajaran}</td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{ba.kelas}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {ba.jumlahHadir} / {ba.jumlahPeserta} (Tidak hadir: {ba.jumlahTidakHadir})
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">
                      {ba.catatanPenting || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(ba)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewRecord(ba)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Preview</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            generateBeritaAcaraPdf({
                              school,
                              record: ba,
                              waktuPelaksanaan: getWaktuPelaksanaan(ba.mataPelajaran),
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap"
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          <span>Cetak</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ba)}
                          className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          title="Hapus Berita Acara"
                          aria-label="Hapus Berita Acara"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      {/* Preview Modal (Printable A4 Document) */}
      {previewRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto"
          onClick={() => setPreviewRecord(null)}
        >
          <div
            className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-3.5">
              <div className="text-sm font-semibold text-slate-900">
                Preview Dokumen Berita Acara (Format A4)
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    generateBeritaAcaraPdf({
                      school,
                      record: previewRecord,
                      waktuPelaksanaan: getWaktuPelaksanaan(previewRecord.mataPelajaran),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Cetak PDF</span>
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
                  onClick={() => setPreviewRecord(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
                  aria-label="Tutup preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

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

              <div className="mt-5 text-center">
                <h3 className="text-sm font-bold uppercase tracking-wide">
                  Berita Acara Pelaksanaan
                </h3>
                <div className="text-xs font-bold uppercase">
                  Ujian Berbasis Komputer (SICBT-Online)
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-800">
                Pada hari ini <strong>{previewRecord.hariTanggal}</strong>, di{' '}
                <strong>{school.namaSekolah}</strong>
                {school.kabupatenKota ? ` ${school.kabupatenKota}` : ''}, telah diselenggarakan
                Ujian Berbasis Komputer (SICBT-Online) dengan rincian sebagai berikut:
              </p>

              <div className="mt-4 space-y-1.5 pl-2 text-xs">
                {[
                  ['1. ID Server / NPSN', school.npsn || '-'],
                  ['2. Sekolah / Madrasah', school.namaSekolah || '-'],
                  ['3. Kabupaten / Kota', school.kabupatenKota || '-'],
                  ['4. Hari / Tanggal', previewRecord.hariTanggal || '-'],
                  ['5. Mata Pelajaran', previewRecord.mataPelajaran || '-'],
                  ['6. Kelas / Rombel', previewRecord.kelas || '-'],
                  ['7. Waktu Pelaksanaan', getWaktuPelaksanaan(previewRecord.mataPelajaran)],
                  ['8. Jumlah Peserta Terdaftar', `${previewRecord.jumlahPeserta} orang`],
                  ['9. Jumlah Peserta Hadir', `${previewRecord.jumlahHadir} orang`],
                  ['10. Jumlah Peserta Tidak Hadir', `${previewRecord.jumlahTidakHadir} orang`],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-12 gap-2">
                    <div className="col-span-4 text-slate-700">{label}</div>
                    <div className="col-span-8 font-semibold text-slate-900 tabular-nums">
                      : {value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 text-xs">
                <div className="font-semibold text-slate-900">
                  Catatan selama pelaksanaan ujian:
                </div>
                <div className="mt-1.5 min-h-[64px] rounded border border-slate-500 p-3 leading-relaxed text-slate-800">
                  {previewRecord.catatanPenting ||
                    'Pelaksanaan ujian berjalan tertib, aman, dan lancar.'}
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-800">
                Demikian berita acara ini dibuat dengan sesungguhnya untuk dapat dipergunakan
                sebagaimana mestinya.
              </p>

              <div className="mt-5 text-right text-xs text-slate-800 pr-4">
                {school.kabupatenKota || '....................'}, {previewRecord.hariTanggal}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-6 text-center text-xs">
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
        open={Boolean(deleteTarget)}
        title="Hapus Berita Acara?"
        message={`Hapus berita acara "${deleteTarget?.mataPelajaran}" (${deleteTarget?.hariTanggal})?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteTarget) {
            onChangeBeritaAcara(beritaAcaraList.filter((b) => b.id !== deleteTarget.id));
            if (editingId === deleteTarget.id) resetForm();
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

