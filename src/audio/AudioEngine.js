/**
 * AudioEngine — manages the Web Audio API graph for binaural stereo widening.
 *
 * Signal flow:
 *   MediaStreamSource -> ChannelSplitter(2)
 *     ch0 (left)  -> dryGainL ---------> ChannelMerger(ch0)
 *                  -> DelayNode -> wetGainL -> ChannelMerger(ch0)
 *     ch1 (right) -> dryGainR ---------> ChannelMerger(ch1)
 *                  -> DelayNode -> wetGainR -> ChannelMerger(ch1)
 *   ChannelMerger -> AnalyserNode -> destination
 *
 * Only the selected delay channel (left or right) has the delay active;
 * the other channel passes through dry-only.
 */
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
    this.dryGainL = null;
    this.dryGainR = null;
    this.wetGainL = null;
    this.wetGainR = null;

    this.delayChannel = 'right';
    this.delayTime = 0.015;
    this.mix = 1.0;

    this._onStreamEnded = null;
  }

  get isCapturing() {
    return this.stream !== null && this.stream.active;
  }

  async startCapture() {
    try {
      this.stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
        preferCurrentTab: false,
      });
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        throw new Error('Permission denied. Please allow tab audio capture.');
      }
      throw err;
    }

    // Stop the video track immediately — we only want audio
    const videoTracks = this.stream.getVideoTracks();
    videoTracks.forEach((track) => track.stop());

    const audioTracks = this.stream.getAudioTracks();
    if (audioTracks.length === 0) {
      this.stream = null;
      throw new Error('No audio track found. Make sure to select a tab with audio and check "Share tab audio".');
    }

    // Listen for the audio track ending (user stops sharing)
    audioTracks[0].addEventListener('ended', () => {
      this.stopCapture();
      if (this._onStreamEnded) this._onStreamEnded();
    });

    this.audioCtx = new AudioContext();

    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }

    this._buildGraph();
  }

  _buildGraph() {
    const ctx = this.audioCtx;

    this.source = ctx.createMediaStreamSource(this.stream);
    this.splitter = ctx.createChannelSplitter(2);
    this.merger = ctx.createChannelMerger(2);

    // Analyser for visualizer
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.8;

    // Delay nodes for each channel
    this.delayNodeL = ctx.createDelay(0.1);
    this.delayNodeR = ctx.createDelay(0.1);

    // Gain nodes: dry (unprocessed) and wet (delayed) for each channel
    this.dryGainL = ctx.createGain();
    this.dryGainR = ctx.createGain();
    this.wetGainL = ctx.createGain();
    this.wetGainR = ctx.createGain();

    // Wire up: source -> splitter
    this.source.connect(this.splitter);

    // Left channel (ch0)
    this.splitter.connect(this.dryGainL, 0);
    this.splitter.connect(this.delayNodeL, 0);
    this.delayNodeL.connect(this.wetGainL);
    this.dryGainL.connect(this.merger, 0, 0);
    this.wetGainL.connect(this.merger, 0, 0);

    // Right channel (ch1)
    this.splitter.connect(this.dryGainR, 1);
    this.splitter.connect(this.delayNodeR, 1);
    this.delayNodeR.connect(this.wetGainR);
    this.dryGainR.connect(this.merger, 0, 1);
    this.wetGainR.connect(this.merger, 0, 1);

    // Merger -> analyser -> output
    this.merger.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Apply initial settings
    this._applyDelayChannel();
    this._applyMix();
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
    this.dryGainL = null;
    this.dryGainR = null;
    this.wetGainL = null;
    this.wetGainR = null;
  }

  setDelayTime(seconds) {
    this.delayTime = seconds;
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    if (this.delayChannel === 'left') {
      this.delayNodeL.delayTime.linearRampToValueAtTime(seconds, now + 0.02);
      this.delayNodeR.delayTime.linearRampToValueAtTime(0, now + 0.02);
    } else {
      this.delayNodeR.delayTime.linearRampToValueAtTime(seconds, now + 0.02);
      this.delayNodeL.delayTime.linearRampToValueAtTime(0, now + 0.02);
    }
  }

  setDelayChannel(channel) {
    this.delayChannel = channel;
    this._applyDelayChannel();
    this._applyMix();
  }

  setMix(value) {
    this.mix = value;
    this._applyMix();
  }

  _applyDelayChannel() {
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    if (this.delayChannel === 'left') {
      this.delayNodeL.delayTime.linearRampToValueAtTime(this.delayTime, now + 0.02);
      this.delayNodeR.delayTime.linearRampToValueAtTime(0, now + 0.02);
    } else {
      this.delayNodeR.delayTime.linearRampToValueAtTime(this.delayTime, now + 0.02);
      this.delayNodeL.delayTime.linearRampToValueAtTime(0, now + 0.02);
    }
  }

  _applyMix() {
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    const wet = this.mix;
    const dry = 1.0 - wet;

    if (this.delayChannel === 'left') {
      this.dryGainL.gain.linearRampToValueAtTime(dry, now + 0.02);
      this.wetGainL.gain.linearRampToValueAtTime(wet, now + 0.02);
      this.dryGainR.gain.linearRampToValueAtTime(1, now + 0.02);
      this.wetGainR.gain.linearRampToValueAtTime(0, now + 0.02);
    } else {
      this.dryGainR.gain.linearRampToValueAtTime(dry, now + 0.02);
      this.wetGainR.gain.linearRampToValueAtTime(wet, now + 0.02);
      this.dryGainL.gain.linearRampToValueAtTime(1, now + 0.02);
      this.wetGainL.gain.linearRampToValueAtTime(0, now + 0.02);
    }
  }

  getAnalyserNode() {
    return this.analyser;
  }

  onStreamEnded(callback) {
    this._onStreamEnded = callback;
  }
}
