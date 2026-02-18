import { DelaySlider } from './DelaySlider';
import { ChannelSelector } from './ChannelSelector';
import { MixSlider } from './MixSlider';

const PRESETS = [
  { label: 'Hint', delay: 0.002, desc: '2 ms' },
  { label: 'Subtle', delay: 0.005, desc: '5 ms' },
  { label: 'Wide', delay: 0.015, desc: '15 ms' },
  { label: 'Deep', delay: 0.030, desc: '30 ms' },
];

export function Controls({
  delayTime,
  delayChannel,
  mix,
  onDelayTimeChange,
  onDelayChannelChange,
  onMixChange,
}) {
  return (
    <div className="w-full flex flex-col gap-4">
      {/* Presets row */}
      <div className="flex gap-2">
        {PRESETS.map((preset) => {
          const isActive = Math.abs(delayTime - preset.delay) < 0.001;
          return (
            <button
              key={preset.label}
              onClick={() => onDelayTimeChange(preset.delay)}
              className={`flex-1 flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-xs font-medium
                transition-all duration-200 cursor-pointer
                ${isActive
                  ? 'bg-gradient-to-b from-primary/10 to-accent/5 text-primary ring-1 ring-primary/20 shadow-sm'
                  : 'bg-slate-50 text-text-secondary hover:bg-slate-100 ring-1 ring-transparent'
                }`}
            >
              <span className="font-semibold text-sm">{preset.label}</span>
              <span className="text-[10px] opacity-60">{preset.desc}</span>
            </button>
          );
        })}
      </div>

      {/* Controls in a compact grid */}
      <div className="grid grid-cols-3 gap-4 items-start">
        <DelaySlider value={delayTime} onChange={onDelayTimeChange} />
        <MixSlider value={mix} onChange={onMixChange} />
        <ChannelSelector value={delayChannel} onChange={onDelayChannelChange} />
      </div>
    </div>
  );
}
