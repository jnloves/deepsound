export function ChannelSelector({ value, onChange }) {
  return (
    <div className="flex flex-col gap-2.5">
      <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
        Delay Channel
      </label>
      <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100">
        <button
          onClick={() => onChange('left')}
          className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer
            ${value === 'left'
              ? 'bg-white text-text shadow-sm'
              : 'text-text-secondary hover:text-text'
            }`}
        >
          Left
        </button>
        <button
          onClick={() => onChange('right')}
          className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer
            ${value === 'right'
              ? 'bg-white text-text shadow-sm'
              : 'text-text-secondary hover:text-text'
            }`}
        >
          Right
        </button>
      </div>
    </div>
  );
}
