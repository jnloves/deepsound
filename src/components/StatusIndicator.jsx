export function StatusIndicator({ isCapturing, error }) {
  if (error) {
    return (
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 text-red-600 text-xs font-semibold tracking-wide uppercase">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
        Error
      </div>
    );
  }

  if (isCapturing) {
    return (
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold tracking-wide uppercase">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-soft-pulse" />
        Live
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 text-text-secondary text-xs font-semibold tracking-wide uppercase">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
      Ready
    </div>
  );
}
