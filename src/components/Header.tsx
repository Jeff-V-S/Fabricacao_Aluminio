interface Props {
  synced: boolean;
  onNew: () => void;
}

export default function Header({ synced, onNew }: Props) {
  const badge = synced
    ? 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30'
    : 'bg-red-500/10 text-red-300 ring-red-400/30';
  const dot = synced ? 'bg-emerald-400' : 'bg-red-400';

  return (
    <header className="sticky top-0 z-30 bg-navy-950/80 backdrop-blur-md border-b border-white/10">
      <div className="max-w-[1920px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* A logo tem letras azul-marinho: fica sobre um fundo branco para aparecer no tema escuro. */}
          <div className="bg-white rounded-xl px-2.5 py-1 shadow-soft">
            <img src="/logo.png" alt="Masitech Installation" className="h-12 w-auto select-none" draggable={false} />
          </div>
          <div className="hidden sm:block h-10 w-px bg-white/15" />
          <div className="hidden sm:block">
            <h1 className="text-base font-bold text-white leading-tight tracking-tight">Fabricação de Alumínio</h1>
            <p className="text-xs text-slate-400">Controle das peças em produção</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ring-1 ${badge}`}>
            <span className="relative flex w-2 h-2">
              <span className={`absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping ${dot}`} />
              <span className={`relative inline-flex w-2 h-2 rounded-full ${dot}`} />
            </span>
            <span>{synced ? 'Sincronizado' : 'Sem conexão'}</span>
          </div>
          <button
            onClick={onNew}
            className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white px-4 py-2 rounded-xl font-semibold text-sm shadow-glow transition"
          >
            <span className="text-lg leading-none">+</span> Nova Peça / OS
          </button>
        </div>
      </div>
      <div className="h-px bg-gradient-to-r from-transparent via-blue-500/70 to-transparent" />
    </header>
  );
}
