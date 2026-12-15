import React, { useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { Teacher } from '../types/sicbt';
import { ConfirmDialog } from './ConfirmDialog';

interface GuruViewProps {
  teachers: Teacher[];
  onChangeTeachers: (next: Teacher[]) => void;
}

export const GuruView: React.FC<GuruViewProps> = ({ teachers, onChangeTeachers }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [no, setNo] = useState<string>(String(teachers.length + 1));
  const [namaGuru, setNamaGuru] = useState<string>('');
  const [mataPelajaran, setMataPelajaran] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Teacher | null>(null);

  const resetForm = (nextNoVal?: number) => {
    setEditingId(null);
    setNo(String(nextNoVal ?? teachers.length + 1));
    setNamaGuru('');
    setMataPelajaran('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!namaGuru.trim() || !mataPelajaran.trim()) {
      setFeedback({ type: 'error', text: 'Nama guru dan mata pelajaran yang diampu wajib diisi.' });
      return;
    }

    const parsedNo = Math.max(1, Number(no) || teachers.length + 1);

    if (editingId) {
      const updated = teachers.map((t) =>
        t.id === editingId
          ? { ...t, no: parsedNo, namaGuru: namaGuru.trim(), mataPelajaran: mataPelajaran.trim() }
          : t
      );
      onChangeTeachers(updated);
      setFeedback({ type: 'success', text: `Data guru "${namaGuru.trim()}" diperbarui.` });
      resetForm(updated.length + 1);
    } else {
      const created: Teacher = {
        id: `tch-${Date.now()}`,
        no: parsedNo,
        namaGuru: namaGuru.trim(),
        mataPelajaran: mataPelajaran.trim(),
      };
      const updated = [...teachers, created];
      onChangeTeachers(updated);
      setFeedback({ type: 'success', text: `Guru "${created.namaGuru}" berhasil ditambahkan.` });
      resetForm(updated.length + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Guru dan Mata Pelajaran
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola daftar guru pengampu dan mata pelajaran untuk bank soal serta jadwal ujian.
        </p>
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

      {/* Form Input */}
      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Data Guru & Mapel' : 'Tambah Data Guru & Mata Pelajaran'}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">No</label>
            <input
              type="number"
              min={1}
              value={no}
              onChange={(e) => setNo(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-700">Nama Guru</label>
            <input
              type="text"
              value={namaGuru}
              onChange={(e) => setNamaGuru(e.target.value)}
              placeholder="Contoh: Dra. Sri Wahyuni, M.Pd."
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-700">
              Mata Pelajaran yang Diampu
            </label>
            <input
              type="text"
              value={mataPelajaran}
              onChange={(e) => setMataPelajaran(e.target.value)}
              placeholder="Contoh: Matematika Wajib"
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            disabled={teachers.length === 0}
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
            <span>{editingId ? 'Simpan Perubahan' : 'Tambah Guru'}</span>
          </button>
        </div>
      </form>

      {/* Table List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Daftar Guru &amp; Mata Pelajaran</h2>
          <span className="text-xs text-slate-500 tabular-nums">{teachers.length} guru terdaftar</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 w-16">No</th>
                <th className="px-4 py-3">Nama Guru</th>
                <th className="px-4 py-3">Mata Pelajaran yang Diampu</th>
                <th className="px-4 py-3 text-right w-40">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teachers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                    Belum ada data guru. Tambahkan guru dan mata pelajaran di formulir di atas.
                  </td>
                </tr>
              ) : (
                teachers.map((t, idx) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 text-slate-600 tabular-nums">{t.no || idx + 1}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{t.namaGuru}</td>
                    <td className="px-4 py-2.5 text-slate-700">{t.mataPelajaran}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(t.id);
                            setNo(String(t.no));
                            setNamaGuru(t.namaGuru);
                            setMataPelajaran(t.mataPelajaran);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(t)}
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
        title="Hapus Semua Data Guru?"
        message={`Seluruh ${teachers.length} data guru dan mata pelajaran akan dihapus.`}
        confirmLabel="Hapus Semua"
        onConfirm={() => {
          onChangeTeachers([]);
          resetForm(1);
          setConfirmClearAll(false);
          setFeedback({ type: 'success', text: 'Seluruh data guru berhasil dihapus.' });
        }}
        onCancel={() => setConfirmClearAll(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Guru?"
        message={`Hapus "${deleteTarget?.namaGuru}" (${deleteTarget?.mataPelajaran})?`}
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteTarget) {
            const next = teachers.filter((t) => t.id !== deleteTarget.id);
            onChangeTeachers(next);
            if (editingId === deleteTarget.id) resetForm(next.length + 1);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
