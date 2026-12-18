import { DEFAULT_ROW_COUNT } from './types';
import type { PartsTable } from './types';

/** Limites para não travar a tela com um arquivo enorme por engano. */
const MAX_COLUMNS = 30;
const MAX_ROWS = 500;

/** Valor de uma célula como texto, no jeito brasileiro (1,5 e 15/12/2026). */
const cellText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(value.getUTCDate())}/${pad(value.getUTCMonth() + 1)}/${value.getUTCFullYear()}`;
  }
  if (typeof value === 'number') return String(value).replace('.', ',');
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  return String(value).trim();
};

/** CSV do Excel brasileiro usa ";"; o internacional usa ",". Aspas protegem o separador. */
function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const sep = (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Lê o texto do CSV; se não for UTF-8 (CSV salvo pelo Excel no Windows), lê como Windows-1252. */
async function readCsvText(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, '');
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export class ImportError extends Error {}

/**
 * Converte a planilha em tabela de peças: a 1ª linha preenchida vira o título das colunas,
 * as demais viram as linhas. Usa só a primeira aba do Excel.
 */
export async function importSheet(file: File): Promise<PartsTable> {
  const name = file.name.toLowerCase();
  let raw: unknown[][];
  if (name.endsWith('.csv') || name.endsWith('.txt')) {
    raw = parseCsv(await readCsvText(file));
  } else if (name.endsWith('.xlsx')) {
    // Carregado só quando alguém importa, para o site abrir mais rápido.
    const { readSheet } = await import('read-excel-file/browser');
    try {
      raw = (await readSheet(file)) as unknown[][];
    } catch {
      throw new ImportError('Não consegui ler esse arquivo do Excel. Ele pode estar corrompido ou protegido por senha.');
    }
  } else if (name.endsWith('.xls')) {
    throw new ImportError('Arquivos .xls (Excel antigo) não são aceitos. No Excel, use "Salvar como" → "Pasta de Trabalho do Excel (.xlsx)".');
  } else {
    throw new ImportError('Escolha um arquivo do Excel (.xlsx) ou CSV (.csv).');
  }

  const rows = raw
    .map(r => (Array.isArray(r) ? r.map(cellText) : []))
    .filter(r => r.some(c => c !== ''));
  if (rows.length === 0) throw new ImportError('A planilha está vazia.');

  // Largura = última coluna que tem algum valor em qualquer linha.
  const width = Math.min(MAX_COLUMNS, Math.max(...rows.map(r => {
    let last = r.length;
    while (last > 0 && r[last - 1] === '') last--;
    return last;
  })));
  const fit = (r: string[]) => Array.from({ length: width }, (_, i) => r[i] ?? '');

  const [header, ...body] = rows;
  const columns = fit(header).map((h, i) => h || `Coluna ${i + 1}`);
  const data = body.slice(0, MAX_ROWS).map(fit);
  // Completa até 6 linhas, como a tabela nova, para sobrar espaço para digitar.
  while (data.length < DEFAULT_ROW_COUNT) data.push(columns.map(() => ''));
  return { columns, rows: data };
}
