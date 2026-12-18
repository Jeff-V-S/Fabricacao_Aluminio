export const STAGES = [
  'Separação',
  'Corte',
  'Solda',
  'Acabamento',
  'Furo/Faqueta',
  'Pronta para Entrega',
  'Conclusão'
] as const;

export type Stage = (typeof STAGES)[number];
export type Priority = 'Baixa' | 'Média' | 'Alta';

export const SERVICE_TYPES = ['Fabricação', 'Remodelagem', 'Manutenção'] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

/** Cor do selo de tipo de serviço no card. */
export const SERVICE_STYLES: Record<ServiceType, string> = {
  'Fabricação': 'bg-blue-600 text-white ring-blue-600',
  Remodelagem: 'bg-violet-600 text-white ring-violet-600',
  'Manutenção': 'bg-orange-500 text-white ring-orange-500'
};

/** Tabela de peças da OS: cabeçalhos editáveis e linhas de texto livre. */
export interface PartsTable {
  columns: string[];
  rows: string[][];
  /** done[i] = peça da linha i pronta. Pode faltar em OS antigas. */
  done?: boolean[];
}

export const DEFAULT_COLUMNS = ['Peça', 'Perfil', 'Comprimento (mm)', 'Largura (mm)', 'Quantidade', 'Obs.'];
export const DEFAULT_ROW_COUNT = 6;

export const emptyTable = (): PartsTable => ({
  columns: [...DEFAULT_COLUMNS],
  rows: Array.from({ length: DEFAULT_ROW_COUNT }, () => DEFAULT_COLUMNS.map(() => ''))
});

const isFilled = (row: string[]) => row.some(cell => cell.trim() !== '');

/** Linhas com pelo menos uma célula preenchida. */
export const filledRows = (table: PartsTable | null | undefined) =>
  table?.rows.filter(isFilled) ?? [];

/** Peças prontas entre as linhas preenchidas. */
export const partsProgress = (table: PartsTable | null | undefined) => {
  let total = 0;
  let done = 0;
  table?.rows.forEach((row, i) => {
    if (!isFilled(row)) return;
    total++;
    if (table.done?.[i]) done++;
  });
  return { done, total };
};

/** "1.200,5", "1200,5", "1200.5" ou "4" → número; qualquer outra coisa → null. */
export const parseNumber = (text: string): number | null => {
  const t = text.trim().replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
  if (/^-?\d+(,\d+)?$/.test(t)) return Number(t.replace(',', '.'));
  if (/^-?\d+\.\d+$/.test(t)) return Number(t);
  return null;
};

export const formatNumber = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

export interface Activity {
  id: string;
  code: string;
  name: string;
  client: string | null;
  stage: Stage;
  priority: Priority;
  serviceType: ServiceType | null;
  parts: PartsTable | null;
  orderNumber: string | null;
  quantityTotal: number | null;
  quantityDelivered: number | null;
  /** Data de entrega (ISO vindo da API, ou AAAA-MM-DD logo após editar). */
  dueDate: string | null;
  notes: string | null;
  createdAt: string;
}

export interface NewActivity {
  name: string;
  code: string;
  client: string;
  stage: Stage;
  priority: Priority;
  /** Vazio = sem tipo definido. */
  serviceType: ServiceType | '';
  parts: PartsTable;
  orderNumber: string;
  quantityTotal: number | null;
  quantityDelivered: number | null;
  /** AAAA-MM-DD, ou null sem data. */
  dueDate: string | null;
  notes: string;
}

export type ActivityAction =
  | ({ action: 'CREATE' } & Partial<NewActivity>)
  | ({ action: 'UPDATE'; id: string } & Partial<NewActivity>)
  | { action: 'UPDATE_STAGE'; id: string; stage: Stage }
  | { action: 'DELETE'; id: string };

export interface StageStyle {
  label: string;
  title: string;
  /** Cor sólida (bolinha, barra de destaque). */
  dot: string;
  /** Fundo suave para o número da etapa. */
  soft: string;
}

export const STAGE_STYLES: Record<Stage, StageStyle> = {
  'Separação': { label: 'Separação', title: 'Separação', dot: 'bg-sky-400', soft: 'bg-sky-400/15 text-sky-300 ring-sky-400/40' },
  'Corte': { label: 'Corte', title: 'Corte', dot: 'bg-cyan-400', soft: 'bg-cyan-400/15 text-cyan-300 ring-cyan-400/40' },
  'Solda': { label: 'Solda', title: 'Solda', dot: 'bg-blue-500', soft: 'bg-blue-500/15 text-blue-300 ring-blue-500/40' },
  'Acabamento': { label: 'Acabamento', title: 'Acabamento', dot: 'bg-indigo-400', soft: 'bg-indigo-400/15 text-indigo-300 ring-indigo-400/40' },
  'Furo/Faqueta': { label: 'Furo/Faqueta', title: 'Furo / Faqueta', dot: 'bg-violet-400', soft: 'bg-violet-400/15 text-violet-300 ring-violet-400/40' },
  'Pronta para Entrega': { label: 'P/ Entrega', title: 'Pronta para Entrega', dot: 'bg-amber-400', soft: 'bg-amber-400/15 text-amber-300 ring-amber-400/40' },
  'Conclusão': { label: 'Conclusão', title: 'Conclusão', dot: 'bg-emerald-400', soft: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/40' }
};

export const PRIORITY_STYLES: Record<Priority, string> = {
  Alta: 'bg-red-50 text-red-700 ring-red-200',
  'Média': 'bg-amber-50 text-amber-700 ring-amber-200',
  Baixa: 'bg-emerald-50 text-emerald-700 ring-emerald-200'
};
