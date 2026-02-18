export function CaptureButton({ isCapturing, onStart, onStop }) {
  if (isCapturing) {
    return (
      <button
        onClick={onStop}
        className="group relative px-8 py-3 rounded-full text-sm font-semibold tracking-wide
                   bg-slate-900 text-white
                   hover:bg-slate-800 active:bg-slate-700
                   transition-all duration-200 cursor-pointer
                   shadow-md shadow-slate-900/20"
      >
        Stop Listening
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        onClick={onStart}
        className="group relative px-10 py-3.5 rounded-full text-sm font-semibold tracking-wide
                   bg-gradient-to-r from-primary to-accent text-white
                   hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5
                   active:translate-y-0
                   transition-all duration-200 cursor-pointer
                   shadow-lg shadow-primary/20"
      >
        Start Listening
      </button>
      <p className="text-xs text-text-secondary tracking-wide">
        Select a browser tab playing music
      </p>
    </div>
  );
}
