export function DelaySlider({ value, onChange }) {
  const ms = Math.round(value * 1000);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">Delay</label>
        <span className="text-sm font-mono text-text-secondary tabular-nums">
          {ms} ms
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
