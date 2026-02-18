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
    <div className="w-full p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm text-center">
      Your browser does not support tab audio capture.
      Please use <strong>Chrome</strong> or <strong>Edge</strong> for the full experience.
    </div>
  );
}

function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="w-full p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
      <span className="flex-1">{message}</span>
      <button
        onClick={onDismiss}
        className="text-red-400 hover:text-red-600 font-bold cursor-pointer"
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
    <div className="min-h-screen bg-background flex flex-col items-center">
      <div className="w-full max-w-lg px-6 pb-12 flex flex-col items-center gap-6">
        <Header />

        <StatusIndicator isCapturing={isCapturing} error={error} />

        <BrowserWarning />
        <ErrorBanner message={error} onDismiss={clearError} />

        <Visualizer getAnalyserNode={getAnalyserNode} isCapturing={isCapturing} />

        <CaptureButton
          isCapturing={isCapturing}
          onStart={startCapture}
          onStop={stopCapture}
        />

        {isCapturing && (
          <div className="w-full bg-white rounded-2xl border border-border shadow-sm p-6 transition-all">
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

        <footer className="mt-8 text-center text-xs text-text-secondary">
          Works best with headphones. Use Chrome or Edge for tab audio capture.
        </footer>
      </div>
    </div>
  );
}

export default App;
