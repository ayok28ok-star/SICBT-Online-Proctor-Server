import React, { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import { Bold, Image as ImageIcon, Italic, Sigma, Trash2, Underline, X } from 'lucide-react';
import { RichContentBlock } from '../types/sicbt';

const FONT_FAMILIES = [
  'Plus Jakarta Sans',
  'Times New Roman',
  'Georgia',
  'Arial',
  'Courier New',
];

const FONT_SIZES = ['12px', '14px', '16px', '18px', '20px', '24px'];

const SCIENTIFIC_TEMPLATES: { label: string; latex: string }[] = [
  { label: 'Pecahan (a/b)', latex: '\\frac{a}{b}' },
  { label: 'Pangkat (xⁿ)', latex: 'x^{2}' },
  { label: 'Akar (√x)', latex: '\\sqrt{x}' },
  { label: 'Akar n (ⁿ√x)', latex: '\\sqrt[n]{x}' },
  { label: 'Integral', latex: '\\int_{a}^{b} f(x)\\,dx' },
  { label: 'Sigma (Σ)', latex: '\\sum_{i=1}^{n} x_i' },
  { label: 'Limit', latex: '\\lim_{x \\to 0} f(x)' },
  { label: 'Matriks 2×2', latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { label: 'Reaksi (→)', latex: '2H_2 + O_2 \\rightarrow 2H_2O' },
  { label: 'Kesetimbangan (⇌)', latex: 'N_2 + 3H_2 \\rightleftharpoons 2NH_3' },
];

const QUICK_SYMBOLS: { label: string; latex: string }[] = [
  { label: 'α', latex: '\\alpha' },
  { label: 'β', latex: '\\beta' },
  { label: 'γ', latex: '\\gamma' },
  { label: 'θ', latex: '\\theta' },
  { label: 'λ', latex: '\\lambda' },
  { label: 'μ', latex: '\\mu' },
  { label: 'π', latex: '\\pi' },
  { label: 'σ', latex: '\\sigma' },
  { label: 'Ω', latex: '\\Omega' },
  { label: 'Δ', latex: '\\Delta' },
  { label: '±', latex: '\\pm' },
  { label: '×', latex: '\\times' },
  { label: '÷', latex: '\\div' },
  { label: '≤', latex: '\\leq' },
  { label: '≥', latex: '\\geq' },
  { label: '≠', latex: '\\neq' },
  { label: '≈', latex: '\\approx' },
  { label: '∞', latex: '\\infty' },
  { label: '°', latex: '^{\\circ}' },
  { label: '→', latex: '\\rightarrow' },
  { label: '⇌', latex: '\\rightleftharpoons' },
  { label: '∈', latex: '\\in' },
  { label: '∪', latex: '\\cup' },
  { label: '∩', latex: '\\cap' },
];

export const KatexInline: React.FC<{ latex: string }> = ({ latex }) => {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!spanRef.current) return;
    try {
      katex.render(latex, spanRef.current, {
        throwOnError: false,
        displayMode: false,
      });
    } catch {
      spanRef.current.textContent = latex;
    }
  }, [latex]);

  return <span ref={spanRef} className="mx-0.5 inline-block align-middle" />;
};

function renderDomNode(node: ChildNode, key: string): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (el.classList.contains('sicbt-math') && el.dataset.latex) {
    return <KatexInline key={key} latex={el.dataset.latex} />;
  }

  const children = Array.from(el.childNodes).map((child, idx) =>
    renderDomNode(child, `${key}-${idx}`)
  );

  switch (tag) {
    case 'b':
    case 'strong':
      return <strong key={key}>{children}</strong>;
    case 'i':
    case 'em':
      return <em key={key}>{children}</em>;
    case 'u':
      return <u key={key}>{children}</u>;
    case 'sup':
      return <sup key={key}>{children}</sup>;
    case 'sub':
      return <sub key={key}>{children}</sub>;
    case 'br':
      return <br key={key} />;
    case 'p':
    case 'div':
      return (
        <div key={key} className="leading-relaxed">
          {children}
        </div>
      );
    default:
      return <span key={key}>{children}</span>;
  }
}

export const SafeRichRenderer: React.FC<{ block: RichContentBlock }> = ({ block }) => {
  const nodes = React.useMemo(() => {
    if (!block.html) return null;
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${block.html}</div>`, 'text/html');
    const root = doc.body.firstChild;
    if (!root) return null;
    return Array.from(root.childNodes).map((child, i) => renderDomNode(child, `n-${i}`));
  }, [block.html]);

  return (
    <div
      style={{
        fontFamily: block.fontFamily || 'Plus Jakarta Sans',
        fontSize: block.fontSize || '14px',
      }}
      className="text-slate-800 space-y-2"
    >
      <div>{nodes}</div>
      {block.imageDataUrl && (
        <img
          src={block.imageDataUrl}
          alt="Lampiran soal"
          className="max-h-56 rounded-lg border border-slate-200 object-contain bg-white p-1"
          referrerPolicy="no-referrer"
        />
      )}
    </div>
  );
};

interface MathFormulaModalProps {
  open: boolean;
  onClose: () => void;
  onInsert: (latex: string) => void;
}

const MathFormulaModal: React.FC<MathFormulaModalProps> = ({ open, onClose, onInsert }) => {
  const [latex, setLatex] = useState('\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Math Formula &amp; Scientific Symbols Editor
            </h3>
            <p className="text-xs text-slate-500">
              Pilih simbol atau tulis rumus LaTeX untuk disisipkan ke soal atau opsi jawaban.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scientific Symbols Palette */}
        <div>
          <div className="text-xs font-medium text-slate-600 mb-2">Simbol Ilmiah Cepat</div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SYMBOLS.map((sym) => (
              <button
                key={sym.label}
                type="button"
                onClick={() => setLatex((prev) => `${prev}${prev ? ' ' : ''}${sym.latex}`)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-sm font-medium text-slate-800 hover:bg-blue-50 hover:border-blue-300"
              >
                {sym.label}
              </button>
            ))}
          </div>
        </div>

        {/* Formula Templates */}
        <div>
          <div className="text-xs font-medium text-slate-600 mb-2">Template Rumus Matematika, Fisika &amp; Kimia</div>
          <div className="flex flex-wrap gap-1.5">
            {SCIENTIFIC_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => setLatex((prev) => `${prev}${prev ? ' ' : ''}${tpl.latex}`)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Ekspresi Rumus (LaTeX)</label>
          <textarea
            rows={2}
            value={latex}
            onChange={(e) => setLatex(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-medium text-slate-500 mb-2">Pratinjau Rumus</div>
          <div className="min-h-[36px] text-lg text-slate-900">
            {latex.trim() ? <KatexInline latex={latex} /> : <span className="text-xs text-slate-400">Kosong</span>}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => setLatex('')}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            Bersihkan Rumus
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                if (latex.trim()) {
                  onInsert(latex.trim());
                  onClose();
                }
              }}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Sisipkan Rumus
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface RichFormulaEditorProps {
  label: string;
  value: RichContentBlock;
  onChange: (next: RichContentBlock) => void;
  compact?: boolean;
  placeholder?: string;
}

export const RichFormulaEditor: React.FC<RichFormulaEditorProps> = ({
  label,
  value,
  onChange,
  compact = false,
  placeholder = 'Tulis isi teks di sini...',
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [formulaModalOpen, setFormulaModalOpen] = useState(false);

  // Sync external html change (like reset or edit load) without breaking typing cursor
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value.html) {
      editorRef.current.innerHTML = value.html || '';
    }
  }, [value.html]);

  const emitHtmlChange = () => {
    if (!editorRef.current) return;
    onChange({
      ...value,
      html: editorRef.current.innerHTML,
    });
  };

  const applyCommand = (command: 'bold' | 'italic' | 'underline') => {
    editorRef.current?.focus();
    document.execCommand(command, false);
    emitHtmlChange();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ ...value, imageDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleInsertLatex = (latex: string) => {
    const escaped = latex.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const chip = `<span class="sicbt-math" data-latex="${escaped}" contenteditable="false" style="display:inline-block;background:#eff6ff;border:1px solid #bfdbfe;border-radius:4px;padding:1px 6px;margin:0 2px;font-family:monospace;font-size:12px;color:#1e40af;">[fx: ${escaped}]</span>&nbsp;`;
    if (editorRef.current) {
      editorRef.current.focus();
      const nextHtml = `${editorRef.current.innerHTML}${chip}`;
      editorRef.current.innerHTML = nextHtml;
      onChange({ ...value, html: nextHtml });
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <span className="text-xs font-semibold text-slate-700">{label}</span>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={value.fontFamily}
            onChange={(e) => onChange({ ...value, fontFamily: e.target.value })}
            aria-label="Jenis Font"
            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            value={value.fontSize}
            onChange={(e) => onChange({ ...value, fontSize: e.target.value })}
            aria-label="Ukuran Font"
            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 tabular-nums focus:border-blue-600 focus:outline-none"
          >
            {FONT_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="h-4 w-px bg-slate-200 mx-0.5" />

          <button
            type="button"
            onClick={() => applyCommand('bold')}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
            title="Bold (B)"
            aria-label="Bold"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyCommand('italic')}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
            title="Italic (I)"
            aria-label="Italic"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => applyCommand('underline')}
            className="rounded border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
            title="Underline (U)"
            aria-label="Underline"
          >
            <Underline className="h-3.5 w-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-200 mx-0.5" />

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            title="Upload Gambar (JPEG, JPG, PNG)"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Gambar</span>
          </button>

          <button
            type="button"
            onClick={() => setFormulaModalOpen(true)}
            className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 whitespace-nowrap"
            title="Math Formula Editor"
          >
            <Sigma className="h-3.5 w-3.5" />
            <span>Rumus</span>
          </button>
        </div>
      </div>

      {/* Editable Surface */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitHtmlChange}
        data-placeholder={placeholder}
        style={{
          fontFamily: value.fontFamily || 'Plus Jakarta Sans',
          fontSize: value.fontSize || '14px',
        }}
        className={`w-full px-3.5 py-2.5 text-slate-900 outline-none focus:bg-blue-50/10 ${
          compact ? 'min-h-[60px]' : 'min-h-[110px]'
        }`}
      />

      {/* Attached Image Preview */}
      {value.imageDataUrl && (
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3 py-2">
          <img
            src={value.imageDataUrl}
            alt="Gambar lampiran"
            className="h-16 rounded border border-slate-200 bg-white object-contain p-0.5"
            referrerPolicy="no-referrer"
          />
          <button
            type="button"
            onClick={() => onChange({ ...value, imageDataUrl: '' })}
            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Hapus Gambar</span>
          </button>
        </div>
      )}

      <MathFormulaModal
        open={formulaModalOpen}
        onClose={() => setFormulaModalOpen(false)}
        onInsert={handleInsertLatex}
      />
    </div>
  );
};
