import { DelaySlider } from './DelaySlider';
import { ChannelSelector } from './ChannelSelector';
import { MixSlider } from './MixSlider';

const PRESETS = [
  { label: 'Subtle', delay: 0.005 },
  { label: 'Wide', delay: 0.015 },
  { label: 'Deep', delay: 0.030 },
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
    <div className="w-full space-y-6">
      {/* Presets */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700">Presets</label>
        <div className="flex gap-2">
          {PRESETS.map((preset) => {
            const isActive = Math.abs(delayTime - preset.delay) < 0.001;
            return (
              <button
                key={preset.label}
                onClick={() => onDelayTimeChange(preset.delay)}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer
                  ${isActive
                    ? 'bg-primary/10 text-primary border border-primary/30'
                    : 'bg-white text-gray-600 border border-border hover:bg-gray-50'
                  }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <DelaySlider value={delayTime} onChange={onDelayTimeChange} />
      <ChannelSelector value={delayChannel} onChange={onDelayChannelChange} />
      <MixSlider value={mix} onChange={onMixChange} />
    </div>
  );
}
