export function DelaySlider({ value, onChange }) {
  const ms = Math.round(value * 1000);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
          Delay
        </label>
        <span className="text-sm font-semibold text-text tabular-nums">
          {ms}<span className="text-text-secondary font-normal ml-0.5">ms</span>
        </span>
      </div>
      <input
        type="range"
        min="1"
        max="50"
        step="1"
        value={ms}
        onChange={(e) => onChange(Number(e.target.value) / 1000)}
        className="w-full"
      />
    </div>
  );
}
