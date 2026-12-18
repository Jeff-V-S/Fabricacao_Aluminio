import { useRef, useState } from 'react';
import { filledRows } from '../types';
import type { PartsTable } from '../types';
import { ImportError, importSheet } from '../importSheet';

interface Props {
  value: PartsTable;
  onChange: (table: PartsTable) => void;
}

const CELL = 'w-full min-w-[90px] bg-transparent px-2 py-1.5 text-sm text-slate-800 outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-400/50 rounded';

/** Tabela editável: começa com 6 colunas × 6 linhas e permite incluir/remover linhas e colunas. */
export default function PartsTableEditor({ value, onChange }: Props) {
  const { columns, rows } = value;
  const fileInput = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const importFile = async (file: File) => {
    if (filledRows(value).length > 0 &&
      !window.confirm('A tabela já tem peças preenchidas. Substituir tudo pelo conteúdo da planilha?')) return;
    setImporting(true);
    setMessage(null);
    try {
      const table = await importSheet(file);
      onChange(table);
      const n = filledRows(table).length;
      setMessage({ ok: true, text: `${n} ${n === 1 ? 'linha importada' : 'linhas importadas'} de "${file.name}". Confira e clique em Salvar.` });
    } catch (err) {
      console.error(err);
      setMessage({ ok: false, text: err instanceof ImportError ? err.message : 'Não foi possível importar essa planilha.' });
    } finally {
      setImporting(false);
    }
  };

  const setHeader = (c: number, text: string) =>
    onChange({ columns: columns.map((h, i) => (i === c ? text : h)), rows });

  const setCell = (r: number, c: number, text: string) =>
    onChange({ columns, rows: rows.map((row, i) => (i === r ? row.map((v, j) => (j === c ? text : v)) : row)) });

  const addRow = () => onChange({ columns, rows: [...rows, columns.map(() => '')] });
  const removeRow = (r: number) => onChange({ columns, rows: rows.filter((_, i) => i !== r) });

  const addColumn = () =>
    onChange({ columns: [...columns, `Coluna ${columns.length + 1}`], rows: rows.map(row => [...row, '']) });
  const removeColumn = (c: number) =>
    onChange({ columns: columns.filter((_, i) => i !== c), rows: rows.map(row => row.filter((_, j) => j !== c)) });

  return (
    <div>
      <div className="overflow-x-auto light-scroll rounded-xl ring-1 ring-slate-200">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-navy-800">
              <th className="w-8 px-1 text-[10px] font-semibold text-slate-400">#</th>
              {columns.map((h, c) => (
                <th key={c} className="p-1 border-l border-white/10">
                  <div className="flex items-center gap-0.5">
                    <input
                      value={h}
                      onChange={e => setHeader(c, e.target.value)}
                      aria-label={`Título da coluna ${c + 1}`}
                      className="w-full min-w-[90px] bg-transparent px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white placeholder:text-slate-500 outline-none focus:bg-white/10 rounded"
                      placeholder={`Coluna ${c + 1}`}
                    />
                    {columns.length > 1 && (
                      <button type="button" onClick={() => removeColumn(c)} title="Remover coluna" aria-label={`Remover coluna ${h || c + 1}`}
                        className="shrink-0 w-5 h-5 rounded text-slate-400 hover:text-white hover:bg-red-500/80 text-xs leading-none">×</button>
                    )}
                  </div>
                </th>
              ))}
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} className="border-t border-slate-200 odd:bg-white even:bg-slate-50/70">
                <td className="px-1 text-center text-[11px] text-slate-400 tabular-nums">{r + 1}</td>
                {row.map((cell, c) => (
                  <td key={c} className="p-0.5 border-l border-slate-200">
                    <input
                      value={cell}
                      onChange={e => setCell(r, c, e.target.value)}
                      aria-label={`Linha ${r + 1}, ${columns[c] || `coluna ${c + 1}`}`}
                      className={CELL}
                    />
                  </td>
                ))}
                <td className="text-center">
                  <button type="button" onClick={() => removeRow(r)} title="Remover linha" aria-label={`Remover linha ${r + 1}`}
                    className="w-6 h-6 rounded text-slate-300 hover:text-red-600 hover:bg-red-50 text-sm leading-none">×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {message && (
        <p role="status" className={`mt-2 text-xs font-medium px-3 py-2 rounded-lg ring-1 ${
          message.ok ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'
        }`}>
          {message.text}
        </p>
      )}
      <div className="flex flex-wrap gap-2 mt-2">
        <input
          ref={fileInput}
          type="file"
          accept=".xlsx,.csv,.xls,.txt"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = ''; // permite escolher o mesmo arquivo de novo
            if (file) void importFile(file);
          }}
        />
        <button type="button" onClick={() => fileInput.current?.click()} disabled={importing}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-3 py-1.5 rounded-lg shadow-sm transition">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path d="M9.25 13.25a.75.75 0 0 0 1.5 0V4.636l2.955 3.129a.75.75 0 0 0 1.09-1.03l-4.25-4.5a.75.75 0 0 0-1.09 0l-4.25 4.5a.75.75 0 1 0 1.09 1.03L9.25 4.636v8.614Z" />
            <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
          </svg>
          {importing ? 'Importando…' : 'Importar planilha (Excel/CSV)'}
        </button>
        <button type="button" onClick={addRow}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 ring-1 ring-blue-200 px-3 py-1.5 rounded-lg transition">
          <span className="text-sm leading-none">+</span> Adicionar linha
        </button>
        <button type="button" onClick={addColumn}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 ring-1 ring-slate-200 px-3 py-1.5 rounded-lg transition">
          <span className="text-sm leading-none">+</span> Adicionar coluna
        </button>
      </div>
    </div>
  );
}
