export function StatusIndicator({ isCapturing, error }) {
  if (error) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50 text-red-600 text-sm font-medium">
        <span className="w-2 h-2 rounded-full bg-red-500" />
        Error
      </div>
    );
  }

  if (isCapturing) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-50 text-green-700 text-sm font-medium">
        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        Capturing audio
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-100 text-text-secondary text-sm font-medium">
      <span className="w-2 h-2 rounded-full bg-gray-400" />
      Idle
    </div>
  );
}
