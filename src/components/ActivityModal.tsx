import { useState } from 'react';
import type { FormEvent } from 'react';
import { SERVICE_STYLES, SERVICE_TYPES, STAGES, STAGE_STYLES, emptyTable } from '../types';
import type { Activity, NewActivity, PartsTable, Priority, ServiceType, Stage } from '../types';
import { toDateKey } from '../dates';
import PartsTableEditor from './PartsTableEditor';

interface Props {
  /** Quando informado, o modal abre preenchido para editar esta atividade. */
  activity?: Activity;
  onClose: () => void;
  onSave: (data: NewActivity) => Promise<void>;
}

const INPUT = 'w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 outline-none transition';
const LABEL = 'block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5';

/** Garante uma tabela válida mesmo se o banco devolver algo incompleto. */
const toTable = (value: PartsTable | null | undefined): PartsTable => {
  if (!value || !Array.isArray(value.columns) || !Array.isArray(value.rows) || value.columns.length === 0) return emptyTable();
  const width = value.columns.length;
  return {
    columns: value.columns.map(String),
    rows: value.rows.map(row => Array.from({ length: width }, (_, i) => String(row?.[i] ?? ''))),
    done: value.rows.map((_, i) => value.done?.[i] === true)
  };
};

export default function ActivityModal({ activity, onClose, onSave }: Props) {
  const editing = activity !== undefined;
  // Tudo como texto enquanto se digita; convertido para número/data ao salvar.
  const [form, setForm] = useState({
    name: activity?.name ?? '',
    code: activity?.code ?? '',
    client: activity?.client ?? '',
    stage: activity?.stage ?? STAGES[0],
    priority: activity?.priority ?? ('Média' as Priority),
    serviceType: (activity?.serviceType ?? '') as ServiceType | '',
    parts: toTable(activity?.parts),
    orderNumber: activity?.orderNumber ?? '',
    quantityTotal: activity?.quantityTotal?.toString() ?? '',
    quantityDelivered: activity?.quantityDelivered?.toString() ?? '',
    dueDate: toDateKey(activity?.dueDate),
    notes: activity?.notes ?? ''
  });
  const [saving, setSaving] = useState(false);

  type Form = typeof form;
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(f => ({ ...f, [key]: value }));

  const toNumber = (v: string) => (v.trim() === '' ? null : Math.max(0, Math.floor(Number(v))));
  const total = toNumber(form.quantityTotal);
  const delivered = toNumber(form.quantityDelivered);
  const overDelivered = total !== null && delivered !== null && delivered > total;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const data: NewActivity = {
      ...form,
      quantityTotal: total,
      quantityDelivered: delivered,
      dueDate: form.dueDate || null
    };
    await onSave(data);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-navy-950/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[94vh]">
        <div className="bg-gradient-to-r from-navy-900 via-navy-700 to-blue-700 px-5 py-4 text-white flex justify-between items-center">
          <h3 className="font-bold text-lg">{editing ? 'Editar OS' : 'Nova OS'}</h3>
          <button onClick={onClose} aria-label="Fechar" className="text-slate-300 hover:text-white text-xl">&times;</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4 overflow-y-auto light-scroll">
          <div>
            <label className={LABEL} htmlFor="itemName">Nome do Item / Estrutura</label>
            <input id="itemName" required value={form.name} onChange={e => set('name', e.target.value)}
              placeholder="Ex: Esquadria de Alumínio Tipo A" className={INPUT} />
          </div>
          <div>
            <p className={LABEL} id="serviceTypeLabel">Tipo de serviço</p>
            <div role="radiogroup" aria-labelledby="serviceTypeLabel" className="grid grid-cols-3 gap-2">
              {SERVICE_TYPES.map(type => {
                const active = form.serviceType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    // Clicar no que já está marcado desmarca.
                    onClick={() => set('serviceType', active ? '' : type)}
                    className={`py-2.5 rounded-xl text-sm font-bold uppercase tracking-wide ring-1 transition ${
                      active ? `${SERVICE_STYLES[type]} shadow` : 'bg-white text-slate-500 ring-slate-300 hover:bg-slate-50 hover:text-slate-700'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={LABEL} htmlFor="itemCode">Código / ID</label>
              <input id="itemCode" required value={form.code} onChange={e => set('code', e.target.value)}
                placeholder="Ex: ALU-001" className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor="clientName">Cliente / Obra</label>
              <input id="clientName" value={form.client} onChange={e => set('client', e.target.value)}
                placeholder="Ex: Obra Ville" className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor="stageSelect">{editing ? 'Etapa' : 'Etapa Inicial'}</label>
              <select id="stageSelect" value={form.stage} onChange={e => set('stage', e.target.value as Stage)} className={INPUT}>
                {STAGES.map((s, i) => <option key={s} value={s}>{`${i + 1}. ${STAGE_STYLES[s].title}`}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL} htmlFor="prioritySelect">Prioridade</label>
              <select id="prioritySelect" value={form.priority} onChange={e => set('priority', e.target.value as Priority)} className={INPUT}>
                <option value="Baixa">Baixa</option>
                <option value="Média">Média</option>
                <option value="Alta">Alta</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={LABEL} htmlFor="orderNumber">Número do pedido</label>
              <input id="orderNumber" value={form.orderNumber} onChange={e => set('orderNumber', e.target.value)}
                placeholder="Ex: PED-2026-045" className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor="dueDate">Data de entrega</label>
              <input id="dueDate" type="date" value={form.dueDate} onChange={e => set('dueDate', e.target.value)}
                className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor="quantityTotal">Quantidade total</label>
              <input id="quantityTotal" type="number" min={0} step={1} inputMode="numeric" value={form.quantityTotal}
                onChange={e => set('quantityTotal', e.target.value)} placeholder="Ex: 20" className={INPUT} />
            </div>
            <div>
              <label className={LABEL} htmlFor="quantityDelivered">Quantidade entregue</label>
              <input id="quantityDelivered" type="number" min={0} step={1} inputMode="numeric" value={form.quantityDelivered}
                onChange={e => set('quantityDelivered', e.target.value)} placeholder="Ex: 8" className={INPUT} />
            </div>
          </div>
          {total !== null && total > 0 && (
            <div className="-mt-1">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Entregue</span>
                <span className={`tabular-nums font-semibold ${overDelivered ? 'text-red-600' : 'text-slate-700'}`}>
                  {delivered ?? 0} de {total} ({Math.round(((delivered ?? 0) / total) * 100)}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full rounded-full ${overDelivered ? 'bg-red-500' : 'bg-blue-600'}`}
                  style={{ width: `${Math.min(100, ((delivered ?? 0) / total) * 100)}%` }} />
              </div>
              {overDelivered && <p className="text-xs text-red-600 mt-1">A quantidade entregue está maior que a total.</p>}
            </div>
          )}
          <div>
            <p className={LABEL}>Tabela de peças</p>
            <PartsTableEditor value={form.parts} onChange={table => set('parts', table)} />
          </div>
          <div>
            <label className={LABEL} htmlFor="notes">Observação</label>
            <textarea id="notes" rows={3} value={form.notes} onChange={e => set('notes', e.target.value)}
              placeholder="Anotações sobre a OS" className={`${INPUT} resize-y`} />
          </div>
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 text-sm font-medium">Cancelar</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:opacity-60 text-white font-medium text-sm shadow">
              {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Salvar OS'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
