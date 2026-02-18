import { useState, useRef, useCallback, useEffect } from 'react';
import { AudioEngine } from '../audio/AudioEngine';

const DEFAULT_DELAY = 0.002;
const DEFAULT_CHANNEL = 'right';
const DEFAULT_MIX = 1.0;

export function useAudioEngine() {
  const engineRef = useRef(null);

  const [isCapturing, setIsCapturing] = useState(false);
  const [delayTime, setDelayTimeState] = useState(DEFAULT_DELAY);
  const [delayChannel, setDelayChannelState] = useState(DEFAULT_CHANNEL);
  const [mix, setMixState] = useState(DEFAULT_MIX);
  const [error, setError] = useState(null);

  const getEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new AudioEngine();
    }
    return engineRef.current;
  }, []);

  useEffect(() => {
    return () => {
      if (engineRef.current) {
        engineRef.current.stopCapture();
        engineRef.current = null;
      }
    };
  }, []);

  const startCapture = useCallback(async () => {
    setError(null);
    const engine = getEngine();

    // Sync current UI state to the engine before starting
    engine.delayTime = delayTime;
    engine.delayChannel = delayChannel;
    engine.mix = mix;

    engine.onStreamEnded(() => {
      setIsCapturing(false);
      engineRef.current = null;
    });

    try {
      await engine.startCapture();
      setIsCapturing(true);
    } catch (err) {
      setError(err.message);
      setIsCapturing(false);
      engineRef.current = null;
    }
  }, [getEngine, delayTime, delayChannel, mix]);

  const stopCapture = useCallback(() => {
    const engine = engineRef.current;
    if (engine) {
      engine.stopCapture();
      engineRef.current = null;
    }
    setIsCapturing(false);
    setError(null);
  }, []);

  const setDelayTime = useCallback((seconds) => {
    setDelayTimeState(seconds);
    engineRef.current?.setDelayTime(seconds);
  }, []);

  const setDelayChannel = useCallback((channel) => {
    setDelayChannelState(channel);
    engineRef.current?.setDelayChannel(channel);
  }, []);

  const setMix = useCallback((value) => {
    setMixState(value);
    engineRef.current?.setMix(value);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const getAnalyserNode = useCallback(() => {
    return engineRef.current?.getAnalyserNode() ?? null;
  }, []);

  return {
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
  };
}
