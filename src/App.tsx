import { useCallback, useEffect, useState } from 'react';
import { fetchActivities, sendAction } from './api';
import { STAGES, STAGE_STYLES } from './types';
import type { Activity, NewActivity, Stage } from './types';
import Header from './components/Header';
import Metrics from './components/Metrics';
import KanbanColumn from './components/KanbanColumn';
import ActivityModal from './components/ActivityModal';
import SearchBar from './components/SearchBar';

const POLL_MS = 3000;

// Minúsculas e sem acentos, para "separacao" achar "Separação" e "joao" achar "João".
const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const matches = (a: Activity, terms: string[]) => {
  const parts = a.parts?.rows.flat().join(' ') ?? '';
  const haystack = normalize([a.code, a.name, a.client ?? '', a.priority, a.serviceType ?? '', parts, a.orderNumber ?? '', a.notes ?? ''].join(' '));
  return terms.every(term => haystack.includes(term));
};

export default function App() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [synced, setSynced] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [search, setSearch] = useState('');

  const terms = normalize(search).split(/\s+/).filter(Boolean);
  const visible = terms.length ? activities.filter(a => matches(a, terms)) : activities;

  const load = useCallback(async () => {
    try {
      setActivities(await fetchActivities());
      setSynced(true);
    } catch (err) {
      console.error('Erro ao carregar dados da API:', err);
      setSynced(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err) {
      console.error(err);
    }
    await load();
  };

  const create = (data: NewActivity) => run(() => sendAction({ action: 'CREATE', ...data }));
  const move = (id: string, stage: Stage) => {
    if (activities.find(a => a.id === id)?.stage === stage) return;
    // Atualização otimista: o card muda de coluna na hora, a API confirma depois.
    setActivities(list => list.map(a => (a.id === id ? { ...a, stage } : a)));
    return run(() => sendAction({ action: 'UPDATE_STAGE', id, stage }));
  };
  const update = (id: string, data: NewActivity) => {
    setActivities(list => list.map(a => (a.id === id ? { ...a, ...data, serviceType: data.serviceType || null } : a)));
    return run(() => sendAction({ action: 'UPDATE', id, ...data }));
  };
  const remove = (id: string) => run(() => sendAction({ action: 'DELETE', id }));

  return (
    <>
      <Header synced={synced} onNew={() => setModalOpen(true)} />
      <main className="flex-1 max-w-[1920px] w-full mx-auto p-4 space-y-5">
        <Metrics activities={activities} />
        <SearchBar value={search} onChange={setSearch} shown={visible.length} total={activities.length} />
        <div className="flex gap-3 overflow-x-auto pb-4 custom-scroll items-start">
          {STAGES.map(stage => (
            <KanbanColumn
              key={stage}
              stage={stage}
              style={STAGE_STYLES[stage]}
              activities={visible.filter(a => a.stage === stage)}
              onMove={move}
              onEdit={setEditing}
              onDelete={remove}
            />
          ))}
        </div>
      </main>
      {modalOpen && <ActivityModal onClose={() => setModalOpen(false)} onSave={create} />}
      {editing && (
        <ActivityModal
          key={editing.id}
          activity={editing}
          onClose={() => setEditing(null)}
          onSave={data => update(editing.id, data)}
        />
      )}
    </>
  );
}
