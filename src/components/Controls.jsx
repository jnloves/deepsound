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
    <div className="w-full flex flex-col gap-3">
      <div className="flex gap-1.5">
        {PRESETS.map((preset) => {
          const isActive = Math.abs(delayTime - preset.delay) < 0.001;
          return (
            <button
              key={preset.label}
              onClick={() => onDelayTimeChange(preset.delay)}
              className={`flex-1 flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg text-[10px] font-medium
                transition-all duration-200 cursor-pointer
                ${isActive
                  ? 'bg-primary-dark/20 text-primary-glow ring-1 ring-primary-dark/30'
                  : 'bg-white/5 text-text-muted hover:bg-white/8 hover:text-text-secondary'
                }`}
            >
              <span className="font-semibold text-xs">{preset.label}</span>
              <span className="opacity-50">{preset.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-4 items-start">
        <DelaySlider value={delayTime} onChange={onDelayTimeChange} />
        <MixSlider value={mix} onChange={onMixChange} />
        <ChannelSelector value={delayChannel} onChange={onDelayChannelChange} />
      </div>
    </div>
  );
}
