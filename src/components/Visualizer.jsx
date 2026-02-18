import { useRef, useEffect, useCallback } from 'react';

const RING_COUNT = 128;
const SMOOTHING = 0.8;
const TWO_PI = Math.PI * 2;

export function Visualizer({ getAnalyserNode, isCapturing }) {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const freqDataRef = useRef(null);
  const prevBarsRef = useRef(new Float32Array(RING_COUNT));
  const phaseRef = useRef(0);
  const avgRef = useRef(0);

  const setupCanvas = useCallback((canvas) => {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    return { ctx, W: rect.width, H: rect.height };
  }, []);

  const drawActive = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = getAnalyserNode();

    if (!canvas || !analyser) {
      animationRef.current = requestAnimationFrame(drawActive);
      return;
    }

    const { ctx, W, H } = setupCanvas(canvas);
    const cx = W / 2;
    const cy = H / 2;
    const maxR = Math.min(W, H) * 0.42;
    const baseR = maxR * 0.32;

    const freqLen = analyser.frequencyBinCount;
    if (!freqDataRef.current || freqDataRef.current.length !== freqLen) {
      freqDataRef.current = new Uint8Array(freqLen);
    }
    analyser.getByteFrequencyData(freqDataRef.current);

    const prevBars = prevBarsRef.current;
    const binSlice = Math.floor(freqLen * 0.75 / RING_COUNT);

    let totalAvg = 0;
    const values = new Float32Array(RING_COUNT);
    for (let i = 0; i < RING_COUNT; i++) {
      let sum = 0;
      for (let j = 0; j < binSlice; j++) {
        sum += freqDataRef.current[i * binSlice + j];
      }
      const raw = sum / binSlice / 255;
      const val = prevBars[i] * SMOOTHING + raw * (1 - SMOOTHING);
      prevBars[i] = val;
      values[i] = val;
      totalAvg += val;
    }
    totalAvg /= RING_COUNT;
    avgRef.current = avgRef.current * 0.85 + totalAvg * 0.15;
    const avg = avgRef.current;

    phaseRef.current += 0.004 + avg * 0.008;
    const phase = phaseRef.current;

    ctx.clearRect(0, 0, W, H);

    // --- Outer glow ---
    const glowR = baseR + maxR * 0.5 * (0.6 + avg * 0.4);
    const glow = ctx.createRadialGradient(cx, cy, baseR * 0.5, cx, cy, glowR);
    glow.addColorStop(0, `rgba(99, 102, 241, ${0.06 + avg * 0.08})`);
    glow.addColorStop(0.5, `rgba(139, 92, 246, ${0.03 + avg * 0.04})`);
    glow.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // --- Concentric rings (3 layers, warp with frequency) ---
    for (let ring = 0; ring < 3; ring++) {
      const ringR = baseR * (1.6 + ring * 0.55) + avg * maxR * 0.08;
      const opacity = 0.06 - ring * 0.015;
      ctx.strokeStyle = `rgba(99, 102, 241, ${opacity})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= RING_COUNT; i++) {
        const angle = (i / RING_COUNT) * TWO_PI;
        const idx = i % RING_COUNT;
        const wobble = values[idx] * maxR * 0.06;
        const r = ringR + wobble + Math.sin(angle * 3 + phase * (1 + ring * 0.3)) * 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // --- Frequency rays ---
    for (let i = 0; i < RING_COUNT; i++) {
      const angle = (i / RING_COUNT) * TWO_PI - Math.PI / 2 + phase * 0.1;
      const val = values[i];
      const rayLen = val * maxR * 0.55;

      if (rayLen < 1) continue;

      const innerR = baseR + baseR * 0.12 * (1 + avg * 0.5);
      const outerR = innerR + rayLen;

      const x1 = cx + Math.cos(angle) * innerR;
      const y1 = cy + Math.sin(angle) * innerR;
      const x2 = cx + Math.cos(angle) * outerR;
      const y2 = cy + Math.sin(angle) * outerR;

      const t = i / RING_COUNT;
      const r = Math.round(99 + t * 80);
      const g = Math.round(102 + t * 20);
      const b = Math.round(241 - t * 50);

      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.5 + val * 0.4})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = TWO_PI * innerR / RING_COUNT * 0.55;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // --- Waveform ring ---
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = `rgba(165, 180, 252, ${0.25 + avg * 0.2})`;
    ctx.beginPath();
    const waveR = baseR * 1.15;
    for (let i = 0; i <= RING_COUNT; i++) {
      const angle = (i / RING_COUNT) * TWO_PI;
      const idx = i % RING_COUNT;
      const displacement = (values[idx] - 0.15) * maxR * 0.12;
      const r = waveR + displacement;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // --- Inner sphere ---
    const sphereR = baseR * (1 + avg * 0.15);

    // Sphere gradient
    const sphereGrad = ctx.createRadialGradient(
      cx - sphereR * 0.2, cy - sphereR * 0.2, 0,
      cx, cy, sphereR
    );
    sphereGrad.addColorStop(0, `rgba(165, 180, 252, ${0.25 + avg * 0.15})`);
    sphereGrad.addColorStop(0.6, `rgba(99, 102, 241, ${0.15 + avg * 0.1})`);
    sphereGrad.addColorStop(1, `rgba(79, 70, 229, ${0.2 + avg * 0.15})`);

    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, sphereR, 0, TWO_PI);
    ctx.fill();

    // Sphere edge
    ctx.strokeStyle = `rgba(129, 140, 248, ${0.2 + avg * 0.15})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner rings on the sphere (rotating latitude lines)
    for (let ring = 1; ring <= 3; ring++) {
      const ringFrac = ring / 4;
      const ellipseW = sphereR * Math.sin(ringFrac * Math.PI);
      const ellipseY = cy + sphereR * Math.cos(ringFrac * Math.PI) * 0.3;
      ctx.strokeStyle = `rgba(165, 180, 252, ${0.08 + avg * 0.06})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(cx, ellipseY, ellipseW, ellipseW * 0.15, phase * 0.3 * ring, 0, TWO_PI);
      ctx.stroke();
    }

    // Center highlight
    const highlightGrad = ctx.createRadialGradient(
      cx - sphereR * 0.15, cy - sphereR * 0.15, 0,
      cx, cy, sphereR * 0.6
    );
    highlightGrad.addColorStop(0, `rgba(255, 255, 255, ${0.12 + avg * 0.08})`);
    highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = highlightGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, sphereR * 0.6, 0, TWO_PI);
    ctx.fill();

    animationRef.current = requestAnimationFrame(drawActive);
  }, [getAnalyserNode, setupCanvas]);

  const drawIdle = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { ctx, W, H } = setupCanvas(canvas);
    const cx = W / 2;
    const cy = H / 2;
    const maxR = Math.min(W, H) * 0.42;
    const baseR = maxR * 0.32;

    ctx.clearRect(0, 0, W, H);

    phaseRef.current += 0.008;
    const phase = phaseRef.current;

    // Ambient glow
    const glow = ctx.createRadialGradient(cx, cy, baseR * 0.3, cx, cy, baseR * 2.5);
    glow.addColorStop(0, 'rgba(99, 102, 241, 0.06)');
    glow.addColorStop(0.5, 'rgba(139, 92, 246, 0.025)');
    glow.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Breathing concentric rings
    for (let ring = 0; ring < 4; ring++) {
      const breathe = Math.sin(phase * 0.8 + ring * 0.7) * 0.04;
      const ringR = baseR * (1.4 + ring * 0.5 + breathe);
      const opacity = 0.06 - ring * 0.012;
      ctx.strokeStyle = `rgba(99, 102, 241, ${opacity})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 0; i <= 128; i++) {
        const angle = (i / 128) * TWO_PI;
        const wobble = Math.sin(angle * 5 + phase + ring) * 1.5 +
                       Math.sin(angle * 3 - phase * 0.7 + ring * 2) * 1;
        const r = ringR + wobble;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Idle sphere
    const breatheR = baseR * (1 + Math.sin(phase * 0.6) * 0.03);

    const sphereGrad = ctx.createRadialGradient(
      cx - breatheR * 0.2, cy - breatheR * 0.2, 0,
      cx, cy, breatheR
    );
    sphereGrad.addColorStop(0, 'rgba(165, 180, 252, 0.2)');
    sphereGrad.addColorStop(0.6, 'rgba(99, 102, 241, 0.12)');
    sphereGrad.addColorStop(1, 'rgba(79, 70, 229, 0.15)');

    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, breatheR, 0, TWO_PI);
    ctx.fill();

    ctx.strokeStyle = 'rgba(129, 140, 248, 0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Latitude lines
    for (let ring = 1; ring <= 3; ring++) {
      const ringFrac = ring / 4;
      const ellipseW = breatheR * Math.sin(ringFrac * Math.PI);
      const ellipseY = cy + breatheR * Math.cos(ringFrac * Math.PI) * 0.3;
      ctx.strokeStyle = 'rgba(165, 180, 252, 0.06)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.ellipse(cx, ellipseY, ellipseW, ellipseW * 0.15, phase * 0.15 * ring, 0, TWO_PI);
      ctx.stroke();
    }

    // Highlight
    const hlGrad = ctx.createRadialGradient(
      cx - breatheR * 0.15, cy - breatheR * 0.15, 0,
      cx, cy, breatheR * 0.5
    );
    hlGrad.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    hlGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hlGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, breatheR * 0.5, 0, TWO_PI);
    ctx.fill();

    animationRef.current = requestAnimationFrame(drawIdle);
  }, [setupCanvas]);

  useEffect(() => {
    if (isCapturing) {
      prevBarsRef.current.fill(0);
      avgRef.current = 0;
      animationRef.current = requestAnimationFrame(drawActive);
    } else {
      phaseRef.current = 0;
      animationRef.current = requestAnimationFrame(drawIdle);
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isCapturing, drawActive, drawIdle]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full"
    />
  );
}
