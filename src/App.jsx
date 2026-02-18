import { useAudioEngine } from './hooks/useAudioEngine';
import { Header } from './components/Header';
import { StatusIndicator } from './components/StatusIndicator';
import { CaptureButton } from './components/CaptureButton';
import { Controls } from './components/Controls';
import { Visualizer } from './components/Visualizer';

function BrowserWarning() {
  const isSupported =
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getDisplayMedia === 'function';

  if (isSupported) return null;

  return (
    <div className="w-full max-w-lg mx-auto p-3 rounded-xl bg-amber-50/80 border border-amber-200/60 text-amber-700 text-xs text-center font-medium">
      Your browser does not support tab audio capture.
      Please use <strong>Chrome</strong> or <strong>Edge</strong>.
    </div>
  );
}

function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="w-full max-w-lg mx-auto p-3 rounded-xl bg-red-50/80 border border-red-200/60 text-red-600 text-xs flex items-start gap-3 font-medium">
      <span className="flex-1">{message}</span>
      <button
        onClick={onDismiss}
        className="text-red-400 hover:text-red-600 font-bold cursor-pointer leading-none"
      >
        &times;
      </button>
    </div>
  );
}

function App() {
  const {
    isCapturing,
    delayTime,
    delayChannel,
    mix,
    error,
    startCapture,
    stopCapture,
    setDelayTime,
    setDelayChannel,
    setMix,
    clearError,
    getAnalyserNode,
  } = useAudioEngine();

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Top bar: header + status */}
      <div className="flex-none flex flex-col items-center px-6 pt-5 pb-2 gap-2">
        <Header />
        <StatusIndicator isCapturing={isCapturing} error={error} />
        <BrowserWarning />
        <ErrorBanner message={error} onDismiss={clearError} />
      </div>

      {/* Center: sphere visualizer fills available space */}
      <div className="flex-1 min-h-0 px-6">
        <Visualizer getAnalyserNode={getAnalyserNode} isCapturing={isCapturing} />
      </div>

      {/* Bottom: button + controls */}
      <div className="flex-none flex flex-col items-center px-6 pt-3 pb-5 gap-4">
        <CaptureButton
          isCapturing={isCapturing}
          onStart={startCapture}
          onStop={stopCapture}
        />

        {isCapturing && (
          <div className="w-full max-w-xl bg-white/80 backdrop-blur-sm rounded-2xl px-6 py-5
                        shadow-lg shadow-slate-900/[0.03] ring-1 ring-black/[0.04]">
            <Controls
              delayTime={delayTime}
              delayChannel={delayChannel}
              mix={mix}
              onDelayTimeChange={setDelayTime}
              onDelayChannelChange={setDelayChannel}
              onMixChange={setMix}
            />
          </div>
        )}

        <p className="text-[10px] text-text-secondary/50 tracking-wide">
          Best with headphones &middot; Chrome or Edge recommended
        </p>
      </div>
    </div>
  );
}

export default App;
