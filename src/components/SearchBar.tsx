interface Props {
  value: string;
  onChange: (value: string) => void;
  shown: number;
  total: number;
}

export default function SearchBar({ value, onChange, shown, total }: Props) {
  const searching = value.trim() !== '';

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex-1 min-w-[240px]">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        >
          <path
            fillRule="evenodd"
            d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z"
            clipRule="evenodd"
          />
        </svg>
        <input
          type="search"
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Escape') onChange('');
          }}
          placeholder="Pesquisar OS por código, nome, cliente, prioridade ou peça da tabela…"
          aria-label="Pesquisar OS"
          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-white/10 bg-navy-900/80 text-sm text-slate-100 shadow-soft placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 [&::-webkit-search-cancel-button]:hidden"
        />
        {searching && (
          <button
            onClick={() => onChange('')}
            aria-label="Limpar pesquisa"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full text-slate-400 hover:text-white hover:bg-white/10 text-sm leading-none"
          >
            ×
          </button>
        )}
      </div>
      {searching && (
        <span className="text-xs text-slate-400 whitespace-nowrap">
          {shown === 0 ? 'Nenhuma OS encontrada' : `${shown} de ${total} OS`}
        </span>
      )}
    </div>
  );
}
