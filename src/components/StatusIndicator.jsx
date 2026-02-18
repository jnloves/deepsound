export function StatusIndicator({ isCapturing, error }) {
  if (error) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 text-red-400 text-[10px] font-semibold tracking-widest uppercase">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
        Error
      </div>
    );
  }

  if (isCapturing) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold tracking-widest uppercase">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-soft-pulse" />
        Live
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 text-text-secondary text-[10px] font-semibold tracking-widest uppercase">
      <span className="w-1.5 h-1.5 rounded-full bg-text-secondary" />
      Ready
    </div>
  );
}
