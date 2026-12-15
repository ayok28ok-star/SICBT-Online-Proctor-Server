import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Download,
  Edit2,
  Plus,
  Search,
  Trash2,
  Upload,
  UserCircle2,
  X,
} from 'lucide-react';
import { Student } from '../types/sicbt';
import { ConfirmDialog } from './ConfirmDialog';

interface SiswaViewProps {
  students: Student[];
  onChangeStudents: (next: Student[]) => void;
}

export const SiswaView: React.FC<SiswaViewProps> = ({ students, onChangeStudents }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [no, setNo] = useState<string>(String(students.length + 1));
  const [fotoUrl, setFotoUrl] = useState<string>('');
  const [nomorUjian, setNomorUjian] = useState<string>('');
  const [namaSiswa, setNamaSiswa] = useState<string>('');
  const [kelas, setKelas] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [filterKelas, setFilterKelas] = useState<string>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const classOptions = useMemo(() => {
    const set = new Set(students.map((s) => s.kelas.trim()).filter(Boolean));
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchKelas = filterKelas === 'ALL' || s.kelas === filterKelas;
      const matchQuery =
        !q ||
        s.namaSiswa.toLowerCase().includes(q) ||
        s.nomorUjian.toLowerCase().includes(q) ||
        s.kelas.toLowerCase().includes(q);
      return matchKelas && matchQuery;
    });
  }, [students, search, filterKelas]);

  const resetForm = (nextNoValue?: number) => {
    setEditingId(null);
    setNo(String(nextNoValue ?? students.length + 1));
    setFotoUrl('');
    setNomorUjian('');
    setNamaSiswa('');
    setKelas('');
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      setFeedback({ type: 'error', text: 'Format foto harus JPEG, JPG, atau PNG.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!nomorUjian.trim() || !namaSiswa.trim() || !kelas.trim()) {
      setFeedback({ type: 'error', text: 'Nomor ujian, nama siswa, dan kelas wajib diisi.' });
      return;
    }

    const parsedNo = Math.max(1, Number(no) || students.length + 1);

    if (editingId) {
      const updated = students.map((s) =>
        s.id === editingId
          ? {
              ...s,
              no: parsedNo,
              fotoUrl,
              nomorUjian: nomorUjian.trim(),
              namaSiswa: namaSiswa.trim(),
              kelas: kelas.trim(),
            }
          : s
      );
      onChangeStudents(updated);
      setFeedback({ type: 'success', text: `Data siswa "${namaSiswa.trim()}" diperbarui.` });
      resetForm(updated.length + 1);
    } else {
      const created: Student = {
        id: `stu-${Date.now()}`,
        no: parsedNo,
        fotoUrl,
        nomorUjian: nomorUjian.trim(),
        namaSiswa: namaSiswa.trim(),
        kelas: kelas.trim(),
      };
      const updated = [...students, created];
      onChangeStudents(updated);
      setFeedback({ type: 'success', text: `Siswa "${created.namaSiswa}" berhasil ditambahkan.` });
      resetForm(updated.length + 1);
    }
  };

  const handleEdit = (student: Student) => {
    setEditingId(student.id);
    setNo(String(student.no));
    setFotoUrl(student.fotoUrl || '');
    setNomorUjian(student.nomorUjian);
    setNamaSiswa(student.namaSiswa);
    setKelas(student.kelas);
    setFeedback(null);
  };

  const handleExport = (format: 'xlsx' | 'csv') => {
    const rows = students.map((s, idx) => ({
      No: s.no || idx + 1,
      'Nomor Ujian': s.nomorUjian,
      'Nama Siswa': s.namaSiswa,
      Kelas: s.kelas,
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Siswa');
    if (format === 'xlsx') {
      XLSX.writeFile(workbook, 'data-siswa-sicbt.xlsx');
    } else {
      XLSX.writeFile(workbook, 'data-siswa-sicbt.csv', { bookType: 'csv' });
    }
    setFeedback({
      type: 'success',
      text: `Export ${format.toUpperCase()} berhasil diunduh (${students.length} data siswa).`,
    });
  };

  const handleDownloadTemplate = () => {
    const sample = [
      { No: 1, 'Nomor Ujian': '26-101-009', 'Nama Siswa': 'Contoh Siswa Pertama', Kelas: 'XII IPA 1' },
      { No: 2, 'Nomor Ujian': '26-101-010', 'Nama Siswa': 'Contoh Siswa Kedua', Kelas: 'XII IPA 2' },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Siswa');
    XLSX.writeFile(wb, 'template-import-siswa-sicbt.xlsx');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet], {
        defval: '',
      });

      if (rows.length === 0) {
        setFeedback({ type: 'error', text: 'File Excel/CSV kosong atau format header tidak terbaca.' });
        return;
      }

      const imported: Student[] = [];
      rows.forEach((rawRow, idx) => {
        const norm: Record<string, string> = {};
        Object.keys(rawRow).forEach((k) => {
          norm[k.trim().toLowerCase()] = String(rawRow[k] ?? '').trim();
        });

        const nomor =
          norm['nomor ujian'] || norm['no ujian'] || norm['nomor_ujian'] || norm['no_ujian'] || '';
        const nama =
          norm['nama siswa'] || norm['nama'] || norm['nama_siswa'] || norm['peserta'] || '';
        const cls = norm['kelas'] || norm['rombel'] || '';
        const rowNo = Number(norm['no']) || students.length + imported.length + 1;

        if (nomor && nama) {
          imported.push({
            id: `stu-imp-${Date.now()}-${idx}`,
            no: rowNo,
            fotoUrl: '',
            nomorUjian: nomor,
            namaSiswa: nama,
            kelas: cls || 'Umum',
          });
        }
      });

      if (imported.length === 0) {
        setFeedback({
          type: 'error',
          text: 'Tidak ditemukan kolom Nomor Ujian dan Nama Siswa yang valid pada file.',
        });
        return;
      }

      const nextList = [...students, ...imported].map((item, idx) => ({
        ...item,
        no: item.no || idx + 1,
      }));
      onChangeStudents(nextList);
      setNo(String(nextList.length + 1));
      setFeedback({
        type: 'success',
        text: `Berhasil mengimpor ${imported.length} data siswa secara otomatis.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Gagal membaca file. Pastikan format Excel (.xlsx/.xls) atau CSV valid.' });
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Excel/CSV Actions */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manajemen Data Siswa</h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola biodata peserta ujian, foto peserta, serta import dan export otomatis Excel/CSV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Template</span>
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import Excel / CSV</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Data Siswa' : 'Tambah Peserta Ujian Baru'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => resetForm()}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-1">
            <label className="block text-xs font-medium text-slate-700">No</label>
            <input
              type="number"
              min={1}
              value={no}
              onChange={(e) => setNo(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-slate-700">Nomor Ujian</label>
            <input
              type="text"
              value={nomorUjian}
              onChange={(e) => setNomorUjian(e.target.value)}
              placeholder="Contoh: 26-101-009"
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-4">
            <label className="block text-xs font-medium text-slate-700">Nama Siswa</label>
            <input
              type="text"
              value={namaSiswa}
              onChange={(e) => setNamaSiswa(e.target.value)}
              placeholder="Nama lengkap siswa"
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Kelas</label>
            <input
              type="text"
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
              placeholder="XII IPA 1"
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Foto Siswa (JPG/PNG)</label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="flex-1 truncate rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                {fotoUrl ? 'Ganti Foto' : 'Upload Foto'}
              </button>
              {fotoUrl && (
                <img
                  src={fotoUrl}
                  alt="Preview siswa"
                  className="h-9 w-9 rounded-lg border border-slate-200 object-cover shrink-0"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            disabled={students.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-40 whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            <span>Hapus Semua Data</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>{editingId ? 'Simpan Perubahan' : 'Tambah Siswa'}</span>
          </button>
        </div>
      </form>

      {/* Table List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">Daftar Peserta Ujian</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredStudents.length} dari {students.length} siswa
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau no. ujian..."
                className="rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <select
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Semua Kelas</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 w-16">No</th>
                <th className="px-4 py-3 w-24">Foto Siswa</th>
                <th className="px-4 py-3">Nomor Ujian</th>
                <th className="px-4 py-3">Nama Siswa</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3 text-right w-40">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                    Belum ada data siswa yang sesuai. Tambahkan siswa atau import file Excel/CSV.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu, idx) => (
                  <tr key={stu.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-600 tabular-nums">{stu.no || idx + 1}</td>
                    <td className="px-4 py-2.5">
                      {stu.fotoUrl ? (
                        <img
                          src={stu.fotoUrl}
                          alt={stu.namaSiswa}
                          className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                          <UserCircle2 className="h-5 w-5" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs font-medium text-slate-800 tabular-nums">
                      {stu.nomorUjian}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{stu.namaSiswa}</td>
                    <td className="px-4 py-2.5 text-slate-600">{stu.kelas}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(stu)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(stu)}
                          className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
        open={confirmClearAll}
        title="Hapus Semua Data Siswa?"
        message={`Seluruh ${students.length} data siswa akan dihapus permanen dari daftar peserta ujian.`}
        confirmLabel="Hapus Semua"
        onConfirm={() => {
          onChangeStudents([]);
          resetForm(1);
          setConfirmClearAll(false);
          setFeedback({ type: 'success', text: 'Seluruh data siswa berhasil dihapus.' });
        }}
        onCancel={() => setConfirmClearAll(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Siswa?"
        message={`Hapus data siswa "${deleteTarget?.namaSiswa}" (${deleteTarget?.nomorUjian})?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteTarget) {
            const next = students.filter((s) => s.id !== deleteTarget.id);
            onChangeStudents(next);
            if (editingId === deleteTarget.id) resetForm(next.length + 1);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
