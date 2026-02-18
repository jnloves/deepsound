import { useState, useRef, useCallback, useEffect } from 'react';
import { AudioEngine } from '../audio/AudioEngine';

const DEFAULT_DELAY = 0.015;
const DEFAULT_CHANNEL = 'right';
const DEFAULT_MIX = 1.0;

export function useAudioEngine() {
  const engineRef = useRef(null);

  const [isCapturing, setIsCapturing] = useState(false);
  const [delayTime, setDelayTimeState] = useState(DEFAULT_DELAY);
  const [delayChannel, setDelayChannelState] = useState(DEFAULT_CHANNEL);
  const [mix, setMixState] = useState(DEFAULT_MIX);
  const [error, setError] = useState(null);

  // Lazily create the engine instance
  const getEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new AudioEngine();
    }
    return engineRef.current;
  }, []);

  // Clean up on unmount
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

    engine.onStreamEnded(() => {
      setIsCapturing(false);
    });

    try {
      await engine.startCapture();
      // Apply current settings after starting
      engine.setDelayTime(delayTime);
      engine.setDelayChannel(delayChannel);
      engine.setMix(mix);
      setIsCapturing(true);
    } catch (err) {
      setError(err.message);
      setIsCapturing(false);
      // Reset the engine so a fresh one is created next time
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
