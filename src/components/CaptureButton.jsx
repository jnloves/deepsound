export function CaptureButton({ isCapturing, onStart, onStop }) {
  if (isCapturing) {
    return (
      <button
        onClick={onStop}
        className="px-7 py-2.5 rounded-full text-xs font-semibold tracking-wider uppercase
                   bg-white/10 text-white/70 border border-white/10
                   hover:bg-white/15 hover:text-white
                   transition-all duration-200 cursor-pointer"
      >
        Stop
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2.5">
      <button
        onClick={onStart}
        className="px-9 py-3 rounded-full text-sm font-semibold tracking-wide
                   bg-gradient-to-r from-primary-dark to-accent text-white
                   hover:shadow-lg hover:shadow-primary-dark/30 hover:-translate-y-0.5
                   active:translate-y-0
                   transition-all duration-200 cursor-pointer
                   shadow-md shadow-primary-dark/20"
      >
        Start Listening
      </button>
      <p className="text-[10px] text-text-muted tracking-wider">
        Select a browser tab playing music
      </p>
    </div>
  );
}
