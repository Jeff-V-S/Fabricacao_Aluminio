import { useRef, useState } from 'react';
import type { ClipboardEvent } from 'react';
import { filledRows, formatNumber, parseNumber, partsProgress } from '../types';
import type { PartsTable } from '../types';
import { ImportError, importSheet } from '../importSheet';

interface Props {
  value: PartsTable;
  onChange: (table: PartsTable) => void;
}

const CELL = 'w-full min-w-[90px] bg-transparent px-2 py-1.5 text-sm text-slate-800 outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-400/50 rounded';

/** Soma da coluna, só quando todas as células preenchidas dela são números. */
function columnTotal(rows: string[][], c: number): number | null {
  const values = rows.map(r => (r[c] ?? '').trim()).filter(v => v !== '');
  if (values.length === 0) return null;
  let sum = 0;
  for (const v of values) {
    const n = parseNumber(v);
    if (n === null) return null;
    sum += n;
  }
  return sum;
}

/**
 * Tabela editável: começa com 6 colunas × 6 linhas, permite incluir/remover linhas e colunas,
 * marcar cada peça como pronta, colar do Excel e mostra o total das colunas numéricas.
 */
export default function PartsTableEditor({ value, onChange }: Props) {
  const { columns, rows } = value;
  const done = rows.map((_, i) => value.done?.[i] === true);
  const fileInput = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const emit = (next: Partial<PartsTable>) => onChange({ columns, rows, done, ...next });

  const importFile = async (file: File) => {
    if (filledRows(value).length > 0 &&
      !window.confirm('A tabela já tem peças preenchidas. Substituir tudo pelo conteúdo da planilha?')) return;
    setImporting(true);
    setMessage(null);
    try {
      const table = await importSheet(file);
      onChange({ ...table, done: table.rows.map(() => false) });
      const n = filledRows(table).length;
      setMessage({ ok: true, text: `${n} ${n === 1 ? 'linha importada' : 'linhas importadas'} de "${file.name}". Confira e clique em Salvar.` });
    } catch (err) {
      console.error(err);
      setMessage({ ok: false, text: err instanceof ImportError ? err.message : 'Não foi possível importar essa planilha.' });
    } finally {
      setImporting(false);
    }
  };

  /** Colar várias células copiadas do Excel: preenche a partir da célula clicada e cria linhas/colunas se faltar. */
  const pasteGrid = (e: ClipboardEvent<HTMLInputElement>, r0: number, c0: number) => {
    const text = e.clipboardData.getData('text/plain').replace(/\r?\n$/, '');
    if (!/[\t\n]/.test(text)) return; // um valor só: cola normal
    e.preventDefault();
    const grid = text.split(/\r?\n/).map(line => line.split('\t').map(v => v.trim()));
    const width = Math.max(columns.length, c0 + Math.max(...grid.map(g => g.length)));
    const height = Math.max(rows.length, r0 + grid.length);
    const nextColumns = Array.from({ length: width }, (_, c) => columns[c] ?? `Coluna ${c + 1}`);
    const nextRows = Array.from({ length: height }, (_, r) =>
      Array.from({ length: width }, (_, c) => grid[r - r0]?.[c - c0] ?? rows[r]?.[c] ?? ''));
    const nextDone = Array.from({ length: height }, (_, r) => done[r] ?? false);
    onChange({ columns: nextColumns, rows: nextRows, done: nextDone });
    setMessage({ ok: true, text: `Colado: ${grid.length} ${grid.length === 1 ? 'linha' : 'linhas'} do Excel. Confira e clique em Salvar.` });
  };

  const setHeader = (c: number, text: string) => emit({ columns: columns.map((h, i) => (i === c ? text : h)) });
  const setCell = (r: number, c: number, text: string) =>
    emit({ rows: rows.map((row, i) => (i === r ? row.map((v, j) => (j === c ? text : v)) : row)) });
  const toggleDone = (r: number) => emit({ done: done.map((d, i) => (i === r ? !d : d)) });

  const addRow = () => emit({ rows: [...rows, columns.map(() => '')], done: [...done, false] });
  const removeRow = (r: number) => emit({ rows: rows.filter((_, i) => i !== r), done: done.filter((_, i) => i !== r) });

  const addColumn = () =>
    emit({ columns: [...columns, `Coluna ${columns.length + 1}`], rows: rows.map(row => [...row, '']) });
  const removeColumn = (c: number) =>
    emit({ columns: columns.filter((_, i) => i !== c), rows: rows.map(row => row.filter((_, j) => j !== c)) });

  const progress = partsProgress({ columns, rows, done });
  const allDone = progress.total > 0 && progress.done === progress.total;
  const markAll = () => emit({ done: rows.map(row => (allDone ? false : row.some(c => c.trim() !== ''))) });

  const filled = filledRows(value);
  const totals = columns.map((_, c) => columnTotal(filled, c));
  const hasTotals = totals.some(t => t !== null);

  return (
    <div>
      {progress.total > 0 && (
        <div className="flex items-center gap-3 mb-2">
          <div className="flex-1">
            <div className="flex justify-between text-xs mb-1">
              <span className="font-semibold text-slate-600">Peças prontas</span>
              <span className={`tabular-nums font-semibold ${allDone ? 'text-emerald-600' : 'text-slate-700'}`}>
                {progress.done} de {progress.total}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
            </div>
          </div>
          <button type="button" onClick={markAll}
            className="shrink-0 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 ring-1 ring-emerald-200 px-2.5 py-1 rounded-lg transition">
            {allDone ? 'Desmarcar todas' : 'Marcar todas'}
          </button>
        </div>
      )}
      <div className="overflow-x-auto light-scroll rounded-xl ring-1 ring-slate-200">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-navy-800">
              <th className="w-8 px-1 text-[10px] font-semibold text-slate-400" title="Peça pronta">✓</th>
              <th className="w-7 px-1 text-[10px] font-semibold text-slate-400">#</th>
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
              <tr key={r} className={`border-t border-slate-200 ${done[r] ? 'bg-emerald-50' : 'odd:bg-white even:bg-slate-50/70'}`}>
                <td className="text-center">
                  <input
                    type="checkbox"
                    checked={done[r]}
                    onChange={() => toggleDone(r)}
                    aria-label={`Peça da linha ${r + 1} pronta`}
                    title="Marcar peça como pronta"
                    className="w-4 h-4 accent-emerald-600 cursor-pointer align-middle"
                  />
                </td>
                <td className={`px-1 text-center text-[11px] tabular-nums ${done[r] ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>{r + 1}</td>
                {row.map((cell, c) => (
                  <td key={c} className="p-0.5 border-l border-slate-200">
                    <input
                      value={cell}
                      onChange={e => setCell(r, c, e.target.value)}
                      onPaste={e => pasteGrid(e, r, c)}
                      aria-label={`Linha ${r + 1}, ${columns[c] || `coluna ${c + 1}`}`}
                      className={`${CELL} ${done[r] ? 'text-emerald-900' : ''}`}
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
          {hasTotals && (
            <tfoot>
              <tr className="border-t-2 border-navy-800/30 bg-slate-100">
                <td colSpan={2} className="px-2 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-600">Total</td>
                {totals.map((t, c) => (
                  <td key={c} className="px-2.5 py-2 border-l border-slate-200 text-sm font-bold text-navy-800 tabular-nums">
                    {t === null ? '' : formatNumber(t)}
                  </td>
                ))}
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="mt-1.5 text-[11px] text-slate-400">
        Dica: copie células no Excel (Ctrl+C), clique numa célula da tabela e cole (Ctrl+V).
      </p>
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
