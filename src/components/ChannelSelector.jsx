export function ChannelSelector({ value, onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-gray-700">Delay Channel</label>
      <div className="flex rounded-lg overflow-hidden border border-border">
        <button
          onClick={() => onChange('left')}
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors cursor-pointer
            ${value === 'left'
              ? 'bg-primary text-white'
              : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
        >
          Left
        </button>
        <button
          onClick={() => onChange('right')}
          className={`flex-1 px-4 py-2 text-sm font-medium transition-colors cursor-pointer border-l border-border
            ${value === 'right'
              ? 'bg-primary text-white'
              : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
        >
          Right
        </button>
      </div>
    </div>
  );
}
