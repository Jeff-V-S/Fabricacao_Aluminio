import type { PartsTable } from '../types';

interface Props {
  value: PartsTable;
  onChange: (table: PartsTable) => void;
}

const CELL = 'w-full min-w-[90px] bg-transparent px-2 py-1.5 text-sm text-slate-800 outline-none focus:bg-blue-50 focus:ring-2 focus:ring-blue-400/50 rounded';

/** Tabela editável: começa com 6 colunas × 6 linhas e permite incluir/remover linhas e colunas. */
export default function PartsTableEditor({ value, onChange }: Props) {
  const { columns, rows } = value;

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
      <div className="flex gap-2 mt-2">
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
