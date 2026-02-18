export function ChannelSelector({ value, onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[10px] font-semibold text-text-muted uppercase tracking-widest">
        Channel
      </label>
      <div className="flex gap-1 p-0.5 rounded-lg bg-white/5">
        <button
          onClick={() => onChange('left')}
          className={`flex-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 cursor-pointer
            ${value === 'left'
              ? 'bg-white/10 text-text shadow-sm'
              : 'text-text-muted hover:text-text-secondary'
            }`}
        >
          Left
        </button>
        <button
          onClick={() => onChange('right')}
          className={`flex-1 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 cursor-pointer
            ${value === 'right'
              ? 'bg-white/10 text-text shadow-sm'
              : 'text-text-muted hover:text-text-secondary'
            }`}
        >
          Right
        </button>
      </div>
    </div>
  );
}
