export function CaptureButton({ isCapturing, onStart, onStop }) {
  if (isCapturing) {
    return (
      <button
        onClick={onStop}
        className="px-8 py-3.5 rounded-xl text-base font-semibold
                   bg-gray-900 text-white
                   hover:bg-gray-800 active:bg-gray-700
                   transition-colors cursor-pointer"
      >
        Stop Listening
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        onClick={onStart}
        className="px-8 py-3.5 rounded-xl text-base font-semibold
                   bg-primary text-white shadow-md shadow-primary/25
                   hover:bg-primary-dark active:bg-blue-700
                   transition-colors cursor-pointer"
      >
        Start Listening
      </button>
      <p className="text-sm text-text-secondary">
        Click to select a browser tab playing music
      </p>
    </div>
  );
}
