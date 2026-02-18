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
    this._keepAliveVideo = null;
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

    const audioTracks = this.stream.getAudioTracks();
    if (audioTracks.length === 0) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
      throw new Error('No audio track found. Make sure to select a tab with audio and check "Share tab audio".');
    }

    // Keep the video track alive by attaching it to a hidden <video> element.
    // Chrome terminates the entire capture session if the video track is
    // unused or too small. Consuming it in a muted video element prevents that.
    const videoTrack = this.stream.getVideoTracks()[0];
    if (videoTrack) {
      this._keepAliveVideo = document.createElement('video');
      this._keepAliveVideo.srcObject = new MediaStream([videoTrack]);
      this._keepAliveVideo.muted = true;
      this._keepAliveVideo.setAttribute('playsinline', '');
      this._keepAliveVideo.style.cssText =
        'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none';
      document.body.appendChild(this._keepAliveVideo);
      this._keepAliveVideo.play().catch(() => {});
    }

    // Only listen for the AUDIO track ending (user clicks "Stop sharing"
    // which ends all tracks, or audio specifically ends). Don't listen on
    // the video track — if it ends independently the audio may still work.
    audioTracks.forEach((track) => {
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

    this.source = ctx.createMediaStreamSource(this.stream);
    this.splitter = ctx.createChannelSplitter(2);
    this.merger = ctx.createChannelMerger(2);

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.8;

    this.source.connect(this.splitter);
    this.merger.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this._connectDelayNodes();
  }

  stopCapture() {
    if (this._keepAliveVideo) {
      this._keepAliveVideo.pause();
      this._keepAliveVideo.srcObject = null;
      this._keepAliveVideo.remove();
      this._keepAliveVideo = null;
    }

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
    if (!this.splitter || !this.merger || !this.audioCtx) return;
    this._connectDelayNodes();
  }

  _connectDelayNodes() {
    const ctx = this.audioCtx;
    const delay = this.effectiveDelay;

    if (this.delayNodeL) {
      try { this.delayNodeL.disconnect(); } catch {}
    }
    if (this.delayNodeR) {
      try { this.delayNodeR.disconnect(); } catch {}
    }

    this.splitter.disconnect();

    this.delayNodeL = ctx.createDelay(0.1);
    this.delayNodeR = ctx.createDelay(0.1);

    if (this.delayChannel === 'left') {
      this.delayNodeL.delayTime.value = delay;
      this.delayNodeR.delayTime.value = 0;
    } else {
      this.delayNodeR.delayTime.value = delay;
      this.delayNodeL.delayTime.value = 0;
    }

    this.splitter.connect(this.delayNodeL, 0);
    this.delayNodeL.connect(this.merger, 0, 0);

    this.splitter.connect(this.delayNodeR, 1);
    this.delayNodeR.connect(this.merger, 0, 1);
  }

  getAnalyserNode() {
    return this.analyser;
  }

  onStreamEnded(callback) {
    this._onStreamEnded = callback;
  }
}
