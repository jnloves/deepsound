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
    <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] text-center font-medium tracking-wide">
      Browser not supported. Use <strong>Chrome</strong> or <strong>Edge</strong>.
    </div>
  );
}

function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 max-w-sm px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-3 font-medium">
      <span className="flex-1">{message}</span>
      <button
        onClick={onDismiss}
        className="text-red-500/60 hover:text-red-400 font-bold cursor-pointer leading-none"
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
    <div className="h-screen w-screen overflow-hidden relative bg-background">
      {/* Visualizer fills the entire screen */}
      <div className="absolute inset-0">
        <Visualizer getAnalyserNode={getAnalyserNode} isCapturing={isCapturing} />
      </div>

      {/* Top overlay: header + status */}
      <div className="absolute top-0 left-0 right-0 z-10 flex flex-col items-center pt-5 gap-2">
        <Header />
        <StatusIndicator isCapturing={isCapturing} error={error} />
      </div>

      <BrowserWarning />
      <ErrorBanner message={error} onDismiss={clearError} />

      {/* Bottom overlay: button + controls */}
      <div className="absolute bottom-0 left-0 right-0 z-10 flex flex-col items-center pb-5 gap-3">
        <CaptureButton
          isCapturing={isCapturing}
          onStart={startCapture}
          onStop={stopCapture}
        />

        {isCapturing && (
          <div className="w-full max-w-lg mx-auto px-4">
            <div className="bg-black/40 backdrop-blur-xl rounded-2xl px-5 py-4
                          border border-white/[0.06]">
              <Controls
                delayTime={delayTime}
                delayChannel={delayChannel}
                mix={mix}
                onDelayTimeChange={setDelayTime}
                onDelayChannelChange={setDelayChannel}
                onMixChange={setMix}
              />
            </div>
          </div>
        )}

        <p className="text-[9px] text-text-muted/50 tracking-widest uppercase">
          Best with headphones
        </p>
      </div>
    </div>
  );
}

export default App;
