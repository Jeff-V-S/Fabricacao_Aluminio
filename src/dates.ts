/** "2026-12-15T00:00:00.000Z" ou "2026-12-15" → "2026-12-15" (sem mexer no fuso). */
export const toDateKey = (value: string | null | undefined) => (value ? value.slice(0, 10) : '');

/** "2026-12-15" → "15/12/2026". */
export const formatDate = (value: string | null | undefined) => {
  const key = toDateKey(value);
  if (!key) return '';
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
};

const todayKey = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Dias até a entrega (negativo = atrasada), contando só datas, sem horas. */
export const daysUntil = (value: string | null | undefined) => {
  const key = toDateKey(value);
  if (!key) return null;
  const ms = Date.parse(`${key}T00:00:00Z`) - Date.parse(`${todayKey()}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
};
