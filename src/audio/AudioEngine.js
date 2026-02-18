/**
 * AudioEngine — binaural stereo widening via simple channel delay.
 *
 * The effect replicates the AirPods offset bug: one channel is delayed
 * by a few milliseconds relative to the other. No dry/wet crossfading
 * (which causes comb filtering). The "mix" control simply scales the
 * effective delay amount.
 *
 * Signal flow:
 *   MediaStreamSource -> ChannelSplitter(2)
 *     ch0 -> DelayNode(L) -> ChannelMerger(ch0)
 *     ch1 -> DelayNode(R) -> ChannelMerger(ch1)
 *   ChannelMerger -> AnalyserNode -> destination
 *
 * One delay node is set to 0 (pass-through), the other to the target
 * delay time. Switching channels just swaps which node has the delay.
 */

function setParam(param, value, ctx) {
  const now = ctx.currentTime;
  param.cancelScheduledValues(0);
  param.setValueAtTime(value, now);
}

export class AudioEngine {
  constructor() {
    this.audioCtx = null;
    this.stream = null;
    this.source = null;
    this.splitter = null;
    this.merger = null;
    this.analyser = null;

    this.delayNodeL = null;
    this.delayNodeR = null;

    this.delayChannel = 'right';
    this.delayTime = 0.002;
    this.mix = 1.0;

    this._onStreamEnded = null;
  }

  get isCapturing() {
    return this.stream !== null && this.stream.active;
  }

  get effectiveDelay() {
    return this.delayTime * this.mix;
  }

  async startCapture() {
    try {
      this.stream = await navigator.mediaDevices.getDisplayMedia({
        // Video track must stay alive or Chrome kills the capture session.
        // Request minimum quality to reduce resource usage.
        video: { width: 1, height: 1, frameRate: 1 },
        audio: true,
        preferCurrentTab: false,
      });
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        throw new Error('Permission denied. Please allow tab audio capture.');
      }
      throw err;
    }

    const audioTracks = this.stream.getAudioTracks();
    if (audioTracks.length === 0) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
      throw new Error('No audio track found. Make sure to select a tab with audio and check "Share tab audio".');
    }

    // Listen for either audio or video track ending (user stops sharing)
    this.stream.getTracks().forEach((track) => {
      track.addEventListener('ended', () => {
        this.stopCapture();
        if (this._onStreamEnded) this._onStreamEnded();
      });
    });

    this.audioCtx = new AudioContext();

    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }

    this._buildGraph();
  }

  _buildGraph() {
    const ctx = this.audioCtx;
    const now = ctx.currentTime;

    this.source = ctx.createMediaStreamSource(this.stream);
    this.splitter = ctx.createChannelSplitter(2);
    this.merger = ctx.createChannelMerger(2);

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.8;

    this.delayNodeL = ctx.createDelay(0.1);
    this.delayNodeR = ctx.createDelay(0.1);

    // Source -> splitter
    this.source.connect(this.splitter);

    // L channel through its delay node
    this.splitter.connect(this.delayNodeL, 0);
    this.delayNodeL.connect(this.merger, 0, 0);

    // R channel through its delay node
    this.splitter.connect(this.delayNodeR, 1);
    this.delayNodeR.connect(this.merger, 0, 1);

    // Output
    this.merger.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Set initial delay values (no ramp needed, graph just started)
    const delay = this.effectiveDelay;
    if (this.delayChannel === 'left') {
      this.delayNodeL.delayTime.setValueAtTime(delay, now);
      this.delayNodeR.delayTime.setValueAtTime(0, now);
    } else {
      this.delayNodeR.delayTime.setValueAtTime(delay, now);
      this.delayNodeL.delayTime.setValueAtTime(0, now);
    }
  }

  stopCapture() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    if (this.source) {
      try { this.source.disconnect(); } catch {}
      this.source = null;
    }

    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }

    this.splitter = null;
    this.merger = null;
    this.analyser = null;
    this.delayNodeL = null;
    this.delayNodeR = null;
  }

  setDelayTime(seconds) {
    this.delayTime = seconds;
    this._applyDelay();
  }

  setDelayChannel(channel) {
    this.delayChannel = channel;
    this._applyDelay();
  }

  setMix(value) {
    this.mix = value;
    this._applyDelay();
  }

  _applyDelay() {
    if (!this.delayNodeL || !this.delayNodeR || !this.audioCtx) return;

    const delay = this.effectiveDelay;

    if (this.delayChannel === 'left') {
      setParam(this.delayNodeL.delayTime, delay, this.audioCtx);
      setParam(this.delayNodeR.delayTime, 0, this.audioCtx);
    } else {
      setParam(this.delayNodeR.delayTime, delay, this.audioCtx);
      setParam(this.delayNodeL.delayTime, 0, this.audioCtx);
    }
  }

  getAnalyserNode() {
    return this.analyser;
  }

  onStreamEnded(callback) {
    this._onStreamEnded = callback;
  }
}
