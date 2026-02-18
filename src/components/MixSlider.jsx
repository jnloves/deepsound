export function MixSlider({ value, onChange }) {
  const pct = Math.round(value * 100);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
          Intensity
        </label>
        <span className="text-sm font-semibold text-text tabular-nums">
          {pct}<span className="text-text-secondary font-normal ml-0.5">%</span>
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
      <div className="flex justify-between text-[10px] text-text-secondary uppercase tracking-widest font-medium">
        <span>Off</span>
        <span>Full</span>
      </div>
    </div>
  );
}
