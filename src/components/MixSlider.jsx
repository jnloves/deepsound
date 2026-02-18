export function MixSlider({ value, onChange }) {
  const pct = Math.round(value * 100);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">Effect Mix</label>
        <span className="text-sm font-mono text-text-secondary tabular-nums">
          {pct}%
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={pct}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full"
      />
      <div className="flex justify-between text-xs text-text-secondary">
        <span>Dry</span>
        <span>Wet</span>
      </div>
    </div>
  );
}
