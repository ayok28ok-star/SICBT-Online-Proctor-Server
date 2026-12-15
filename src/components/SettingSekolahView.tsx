import React, { useEffect, useRef, useState } from 'react';
import { Building2, CheckCircle2, Trash2, Upload } from 'lucide-react';
import { AkreditasiType, SchoolSettings } from '../types/sicbt';

interface SettingSekolahViewProps {
  school: SchoolSettings;
  onSaveSchool: (next: SchoolSettings) => void;
}

export const SettingSekolahView: React.FC<SettingSekolahViewProps> = ({ school, onSaveSchool }) => {
  const [form, setForm] = useState<SchoolSettings>(school);
  const [savedNotice, setSavedNotice] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(school);
  }, [school]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSchool(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Setting Sekolah</h1>
        <p className="mt-1 text-sm text-slate-600">
          Identitas sekolah dan logo ini otomatis digunakan pada Kop Surat Daftar Hadir PDF dan Berita Acara.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>Profil dan identitas sekolah berhasil disimpan.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        {/* Logo Upload + Kop Preview */}
        <div className="flex flex-col gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
            {form.logoDataUrl ? (
              <img
                src={form.logoDataUrl}
                alt="Logo Sekolah"
                className="h-full w-full object-contain p-2"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Building2 className="h-9 w-9 text-slate-400" />
            )}
          </div>
          <div className="space-y-2">
            <div className="text-sm font-semibold text-slate-900">Logo Sekolah (JPEG / JPG / PNG)</div>
            <p className="text-xs text-slate-500">
              Direkomendasikan rasio 1:1 dengan latar belakang transparan atau putih untuk Kop Surat cetak PDF.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Logo Sekolah</span>
              </button>
              {form.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, logoDataUrl: '' }))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Logo</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Nama Sekolah</label>
            <input
              type="text"
              value={form.namaSekolah}
              onChange={(e) => setForm((p) => ({ ...p, namaSekolah: e.target.value }))}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Akreditasi</label>
            <select
              value={form.akreditasi}
              onChange={(e) => setForm((p) => ({ ...p, akreditasi: e.target.value as AkreditasiType }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="A">Akreditasi A</option>
              <option value="B">Akreditasi B</option>
              <option value="C">Akreditasi C</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">NPSN</label>
            <input
              type="text"
              value={form.npsn}
              onChange={(e) => setForm((p) => ({ ...p, npsn: e.target.value }))}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Nama Kepala Sekolah</label>
            <input
              type="text"
              value={form.namaKepalaSekolah}
              onChange={(e) => setForm((p) => ({ ...p, namaKepalaSekolah: e.target.value }))}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">NIP Kepala Sekolah</label>
            <input
              type="text"
              value={form.nipKepalaSekolah}
              onChange={(e) => setForm((p) => ({ ...p, nipKepalaSekolah: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Kabupaten / Kota</label>
            <input
              type="text"
              value={form.kabupatenKota}
              onChange={(e) => setForm((p) => ({ ...p, kabupatenKota: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Telepon Sekolah</label>
            <input
              type="text"
              value={form.telepon}
              onChange={(e) => setForm((p) => ({ ...p, telepon: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Nama Proktor Utama</label>
            <input
              type="text"
              value={form.proktorUtama}
              onChange={(e) => setForm((p) => ({ ...p, proktorUtama: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-slate-700">Alamat Lengkap Sekolah</label>
            <textarea
              rows={2}
              value={form.alamat}
              onChange={(e) => setForm((p) => ({ ...p, alamat: e.target.value }))}
              required
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Simpan Pengaturan Sekolah
          </button>
        </div>
      </form>
    </div>
  );
};
