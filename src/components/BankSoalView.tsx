import React, { useMemo, useState } from 'react';
import { CheckCircle2, Edit2, Plus, Trash2 } from 'lucide-react';
import {
  ExamCategory,
  OptionKey,
  QuestionBankConfig,
  QuestionItem,
  QuestionType,
  RichContentBlock,
  Teacher,
} from '../types/sicbt';
import { ConfirmDialog } from './ConfirmDialog';
import { RichFormulaEditor, SafeRichRenderer } from './RichFormulaEditor';

interface BankSoalViewProps {
  bankConfig: QuestionBankConfig;
  questions: QuestionItem[];
  teachers: Teacher[];
  onChangeBankConfig: (next: QuestionBankConfig) => void;
  onChangeQuestions: (next: QuestionItem[]) => void;
}

const emptyBlock = (): RichContentBlock => ({
  html: '',
  fontFamily: 'Plus Jakarta Sans',
  fontSize: '14px',
  imageDataUrl: '',
});

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export const BankSoalView: React.FC<BankSoalViewProps> = ({
  bankConfig,
  questions,
  teachers,
  onChangeBankConfig,
  onChangeQuestions,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bentukSoal, setBentukSoal] = useState<QuestionType>('PG');
  const [pertanyaan, setPertanyaan] = useState<RichContentBlock>(emptyBlock);
  const [opsiA, setOpsiA] = useState<RichContentBlock>(emptyBlock);
  const [opsiB, setOpsiB] = useState<RichContentBlock>(emptyBlock);
  const [opsiC, setOpsiC] = useState<RichContentBlock>(emptyBlock);
  const [opsiD, setOpsiD] = useState<RichContentBlock>(emptyBlock);
  const [kunciPG, setKunciPG] = useState<OptionKey>('A');
  const [kunciPGK, setKunciPGK] = useState<OptionKey[]>(['A', 'B']);
  const [kunciEssay, setKunciEssay] = useState<string>('');
  const [filterMapel, setFilterMapel] = useState<string>('ALL');
  const [filterJenis, setFilterJenis] = useState<string>('ALL');
  const [notice, setNotice] = useState<string>('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<QuestionItem | null>(null);

  const subjectOptions = useMemo(() => {
    const set = new Set(teachers.map((t) => t.mataPelajaran).filter(Boolean));
    questions.forEach((q) => set.add(q.mataPelajaran));
    if (bankConfig.mataPelajaran) set.add(bankConfig.mataPelajaran);
    return Array.from(set);
  }, [teachers, questions, bankConfig.mataPelajaran]);

  const totalBobot =
    Number(bankConfig.bobotPG || 0) +
    Number(bankConfig.bobotPGK || 0) +
    Number(bankConfig.bobotEssay || 0);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const mOk = filterMapel === 'ALL' || q.mataPelajaran === filterMapel;
      const jOk = filterJenis === 'ALL' || q.jenisUjian === filterJenis;
      return mOk && jOk;
    });
  }, [questions, filterMapel, filterJenis]);

  const resetQuestionEditor = () => {
    setEditingId(null);
    setPertanyaan(emptyBlock());
    setOpsiA(emptyBlock());
    setOpsiB(emptyBlock());
    setOpsiC(emptyBlock());
    setOpsiD(emptyBlock());
    setKunciPG('A');
    setKunciPGK(['A', 'B']);
    setKunciEssay('');
  };

  const togglePGKKey = (opt: OptionKey) => {
    setKunciPGK((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt].sort()
    );
  };

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pertanyaan.html.trim() && !pertanyaan.imageDataUrl) {
      setNotice('Isi pertanyaan atau unggah gambar soal terlebih dahulu.');
      return;
    }

    if (editingId) {
      const updated = questions.map((q) =>
        q.id === editingId
          ? {
              ...q,
              jenisUjian: bankConfig.jenisUjian,
              mataPelajaran: bankConfig.mataPelajaran,
              kkm: bankConfig.kkm,
              bobotPG: bankConfig.bobotPG,
              bobotPGK: bankConfig.bobotPGK,
              bobotEssay: bankConfig.bobotEssay,
              bentukSoal,
              pertanyaan,
              opsiA,
              opsiB,
              opsiC,
              opsiD,
              kunciPG,
              kunciPGK,
              kunciEssay,
            }
          : q
      );
      onChangeQuestions(updated);
      setNotice('Butir soal berhasil diperbarui.');
      resetQuestionEditor();
    } else {
      const created: QuestionItem = {
        id: `q-${Date.now()}`,
        no: questions.length + 1,
        jenisUjian: bankConfig.jenisUjian,
        mataPelajaran: bankConfig.mataPelajaran,
        kkm: bankConfig.kkm,
        bobotPG: bankConfig.bobotPG,
        bobotPGK: bankConfig.bobotPGK,
        bobotEssay: bankConfig.bobotEssay,
        bentukSoal,
        pertanyaan,
        opsiA,
        opsiB,
        opsiC,
        opsiD,
        kunciPG,
        kunciPGK,
        kunciEssay,
      };
      onChangeQuestions([...questions, created]);
      setNotice(`Soal #${created.no} (${bentukSoal}) berhasil ditambahkan ke Bank Soal.`);
      resetQuestionEditor();
    }
  };

  const handleLoadEdit = (q: QuestionItem) => {
    setEditingId(q.id);
    onChangeBankConfig({
      jenisUjian: q.jenisUjian,
      mataPelajaran: q.mataPelajaran,
      kkm: q.kkm,
      bobotPG: q.bobotPG,
      bobotPGK: q.bobotPGK,
      bobotEssay: q.bobotEssay,
    });
    setBentukSoal(q.bentukSoal);
    setPertanyaan(q.pertanyaan);
    setOpsiA(q.opsiA);
    setOpsiB(q.opsiB);
    setOpsiC(q.opsiC);
    setOpsiD(q.opsiD);
    setKunciPG(q.kunciPG);
    setKunciPGK(q.kunciPGK);
    setKunciEssay(q.kunciEssay);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bank Soal SICBT</h1>
        <p className="mt-1 text-sm text-slate-600">
          Atur jenis ujian, KKM, bobot penilaian, serta susun soal Pilihan Ganda, PG Kompleks, dan Uraian lengkap dengan gambar &amp; editor rumus ilmiah.
        </p>
      </div>

      {/* Exam Config: Jenis Ujian, Kategori Mapel, KKM, Bobot */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Parameter Paket Soal &amp; Bobot Penilaian
          </h2>
          <span
            className={`text-xs font-semibold tabular-nums ${
              totalBobot === 100 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            Total Bobot: {totalBobot}% {totalBobot === 100 ? '(Valid)' : '(Idealnya 100%)'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="block text-xs font-medium text-slate-700">Jenis Ujian</label>
            <select
              value={bankConfig.jenisUjian}
              onChange={(e) =>
                onChangeBankConfig({ ...bankConfig, jenisUjian: e.target.value as ExamCategory })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="Ulangan Harian">Ulangan Harian</option>
              <option value="STS">STS (Sumatif Tengah Semester)</option>
              <option value="SAS">SAS (Sumatif Akhir Semester)</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Kategori Mata Pelajaran</label>
            <input
              list="bank-soal-mapel"
              value={bankConfig.mataPelajaran}
              onChange={(e) =>
                onChangeBankConfig({ ...bankConfig, mataPelajaran: e.target.value })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <datalist id="bank-soal-mapel">
              {subjectOptions.map((sub) => (
                <option key={sub} value={sub} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">KKM</label>
            <input
              type="number"
              min={0}
              max={100}
              value={bankConfig.kkm}
              onChange={(e) =>
                onChangeBankConfig({ ...bankConfig, kkm: Number(e.target.value) || 0 })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2 grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Bobot PG (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={bankConfig.bobotPG}
                onChange={(e) =>
                  onChangeBankConfig({ ...bankConfig, bobotPG: Number(e.target.value) || 0 })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">PGK (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={bankConfig.bobotPGK}
                onChange={(e) =>
                  onChangeBankConfig({ ...bankConfig, bobotPGK: Number(e.target.value) || 0 })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Uraian (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={bankConfig.bobotEssay}
                onChange={(e) =>
                  onChangeBankConfig({ ...bankConfig, bobotEssay: Number(e.target.value) || 0 })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Question Composer */}
      <form onSubmit={handleSubmitQuestion} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? 'Edit Butir Soal' : 'Buat Butir Soal Baru'}
            </h2>
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'PG', label: 'Pilihan Ganda' },
                  { id: 'PGK', label: 'PG Kompleks' },
                  { id: 'ESSAY', label: 'Uraian / Essay' },
                ] as { id: QuestionType; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBentukSoal(tab.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    bentukSoal === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetQuestionEditor}
              className="text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Batal Edit
            </button>
          )}
        </div>

        <RichFormulaEditor
          label="Pertanyaan / Stimulus Soal"
          value={pertanyaan}
          onChange={setPertanyaan}
          placeholder="Ketik pertanyaan, gunakan B/I/U, unggah gambar, atau sisipkan rumus ilmiah..."
        />

        {bentukSoal !== 'ESSAY' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <RichFormulaEditor label="Opsi Jawaban A" value={opsiA} onChange={setOpsiA} compact />
              <RichFormulaEditor label="Opsi Jawaban B" value={opsiB} onChange={setOpsiB} compact />
              <RichFormulaEditor label="Opsi Jawaban C" value={opsiC} onChange={setOpsiC} compact />
              <RichFormulaEditor label="Opsi Jawaban D" value={opsiD} onChange={setOpsiD} compact />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                {bentukSoal === 'PG'
                  ? 'Kunci Jawaban Pilihan Ganda (Pilih 1 Jawaban Benar)'
                  : 'Kunci Jawaban Pilihan Ganda Kompleks (Bisa Pilih Lebih dari 1)'}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {OPTION_KEYS.map((opt) => {
                  const selected =
                    bentukSoal === 'PG' ? kunciPG === opt : kunciPGK.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        bentukSoal === 'PG' ? setKunciPG(opt) : togglePGKKey(opt)
                      }
                      className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                        selected
                          ? 'border-blue-700 bg-blue-700 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>Opsi {opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Kunci Jawaban / Rubrik Penilaian Uraian
            </label>
            <textarea
              rows={3}
              value={kunciEssay}
              onChange={(e) => setKunciEssay(e.target.value)}
              placeholder="Tuliskan langkah penyelesaian atau kata kunci penilaian soal uraian..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            disabled={questions.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            <span>Hapus Semua Soal</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" />
            <span>{editingId ? 'Simpan Perubahan Soal' : 'Tambah ke Bank Soal'}</span>
          </button>
        </div>
      </form>

      {/* Question Bank List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Daftar Soal Tersimpan</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              Menampilkan {filteredQuestions.length} dari {questions.length} butir soal
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterJenis}
              onChange={(e) => setFilterJenis(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Semua Jenis Ujian</option>
              <option value="Ulangan Harian">Ulangan Harian</option>
              <option value="STS">STS</option>
              <option value="SAS">SAS</option>
            </select>
            <select
              value={filterMapel}
              onChange={(e) => setFilterMapel(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="ALL">Semua Mata Pelajaran</option>
              {subjectOptions.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredQuestions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Belum ada butir soal untuk filter ini. Tambahkan soal melalui editor di atas.
            </div>
          ) : (
            filteredQuestions.map((q, idx) => (
              <div key={q.id} className="p-6 space-y-3 hover:bg-slate-50/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-900 tabular-nums">Soal #{idx + 1}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{q.jenisUjian}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{q.mataPelajaran}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-medium text-blue-700">
                      {q.bentukSoal === 'PG'
                        ? 'Pilihan Ganda'
                        : q.bentukSoal === 'PGK'
                        ? 'Pilihan Ganda Kompleks'
                        : 'Uraian / Essay'}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">KKM {q.kkm}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadEdit(q)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(q)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>

                <SafeRichRenderer block={q.pertanyaan} />

                {q.bentukSoal !== 'ESSAY' ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-2">
                    {(
                      [
                        { key: 'A' as OptionKey, block: q.opsiA },
                        { key: 'B' as OptionKey, block: q.opsiB },
                        { key: 'C' as OptionKey, block: q.opsiC },
                        { key: 'D' as OptionKey, block: q.opsiD },
                      ]
                    ).map((opt) => {
                      const isKey =
                        q.bentukSoal === 'PG'
                          ? q.kunciPG === opt.key
                          : q.kunciPGK.includes(opt.key);
                      return (
                        <div
                          key={opt.key}
                          className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm ${
                            isKey
                              ? 'border-emerald-300 bg-emerald-50/70'
                              : 'border-slate-200 bg-slate-50/50'
                          }`}
                        >
                          <span
                            className={`font-mono text-xs font-bold ${
                              isKey ? 'text-emerald-800' : 'text-slate-600'
                            }`}
                          >
                            {opt.key}.
                          </span>
                          <div className="flex-1">
                            <SafeRichRenderer block={opt.block} />
                          </div>
                          {isKey && (
                            <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                              Kunci
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">Kunci / Rubrik: </span>
                    {q.kunciEssay || '-'}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearAll}
        title="Hapus Semua Soal?"
        message={`Seluruh ${questions.length} butir soal di Bank Soal akan dihapus permanen.`}
        confirmLabel="Hapus Semua"
        onConfirm={() => {
          onChangeQuestions([]);
          resetQuestionEditor();
          setConfirmClearAll(false);
        }}
        onCancel={() => setConfirmClearAll(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Butir Soal?"
        message="Butir soal yang dipilih akan dihapus dari Bank Soal."
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteTarget) {
            onChangeQuestions(questions.filter((q) => q.id !== deleteTarget.id));
            if (editingId === deleteTarget.id) resetQuestionEditor();
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
