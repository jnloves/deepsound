import { useRef, useEffect, useCallback } from 'react';

const RING_COUNT = 128;
const SMOOTHING = 0.78;
const TWO_PI = Math.PI * 2;

function hsl(h, s, l, a = 1) {
  return `hsla(${h % 360}, ${s}%, ${l}%, ${a})`;
}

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
    const maxR = Math.min(W, H) * 0.46;
    const baseR = maxR * 0.28;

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

    phaseRef.current += 0.003 + avg * 0.006;
    const phase = phaseRef.current;
    const hueShift = phase * 15;

    ctx.clearRect(0, 0, W, H);

    // --- Multi-color outer glow ---
    const glowR = baseR + maxR * 0.75 * (0.5 + avg * 0.5);
    const glow = ctx.createRadialGradient(cx, cy, baseR * 0.2, cx, cy, glowR);
    glow.addColorStop(0, hsl(260 + hueShift, 80, 60, 0.1 + avg * 0.12));
    glow.addColorStop(0.3, hsl(300 + hueShift, 70, 50, 0.05 + avg * 0.06));
    glow.addColorStop(0.6, hsl(220 + hueShift, 75, 55, 0.02 + avg * 0.03));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // --- Concentric rings (each a different hue) ---
    for (let ring = 0; ring < 4; ring++) {
      const ringR = baseR * (1.5 + ring * 0.6) + avg * maxR * 0.1;
      const opacity = 0.14 - ring * 0.03;
      const ringHue = hueShift + ring * 60;
      ctx.strokeStyle = hsl(ringHue, 70, 65, opacity);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 0; i <= RING_COUNT; i++) {
        const angle = (i / RING_COUNT) * TWO_PI;
        const idx = i % RING_COUNT;
        const wobble = values[idx] * maxR * 0.08;
        const r = ringR + wobble + Math.sin(angle * 3 + phase * (1 + ring * 0.3)) * 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // --- Frequency rays (full spectrum) ---
    for (let i = 0; i < RING_COUNT; i++) {
      const angle = (i / RING_COUNT) * TWO_PI - Math.PI / 2 + phase * 0.08;
      const val = values[i];
      const rayLen = val * maxR * 0.65;

      if (rayLen < 1) continue;

      const innerR = baseR + baseR * 0.1 * (1 + avg * 0.5);
      const outerR = innerR + rayLen;

      const x1 = cx + Math.cos(angle) * innerR;
      const y1 = cy + Math.sin(angle) * innerR;
      const x2 = cx + Math.cos(angle) * outerR;
      const y2 = cy + Math.sin(angle) * outerR;

      const rayHue = (i / RING_COUNT) * 360 + hueShift;

      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, hsl(rayHue, 85, 65, 0.8 + val * 0.2));
      grad.addColorStop(0.5, hsl(rayHue + 20, 80, 55, 0.3 + val * 0.15));
      grad.addColorStop(1, hsl(rayHue + 40, 75, 50, 0));

      ctx.strokeStyle = grad;
      ctx.lineWidth = TWO_PI * innerR / RING_COUNT * 0.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // --- Waveform ring (rainbow) ---
    const waveR = baseR * 1.12;
    for (let i = 0; i < RING_COUNT; i++) {
      const angle0 = (i / RING_COUNT) * TWO_PI;
      const angle1 = ((i + 1) / RING_COUNT) * TWO_PI;
      const idx0 = i;
      const idx1 = (i + 1) % RING_COUNT;

      const d0 = (values[idx0] - 0.1) * maxR * 0.15;
      const d1 = (values[idx1] - 0.1) * maxR * 0.15;
      const r0 = waveR + d0;
      const r1 = waveR + d1;

      const x0 = cx + Math.cos(angle0) * r0;
      const y0 = cy + Math.sin(angle0) * r0;
      const x1 = cx + Math.cos(angle1) * r1;
      const y1 = cy + Math.sin(angle1) * r1;

      const segHue = (i / RING_COUNT) * 360 + hueShift;
      ctx.strokeStyle = hsl(segHue, 75, 65, 0.3 + avg * 0.25);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // --- Inner sphere (multi-color gradient) ---
    const sphereR = baseR * (1 + avg * 0.2);

    const sphereGrad = ctx.createRadialGradient(
      cx - sphereR * 0.2, cy - sphereR * 0.25, 0,
      cx, cy, sphereR
    );
    sphereGrad.addColorStop(0, hsl(280 + hueShift, 70, 75, 0.2 + avg * 0.2));
    sphereGrad.addColorStop(0.4, hsl(240 + hueShift, 65, 60, 0.12 + avg * 0.12));
    sphereGrad.addColorStop(0.8, hsl(320 + hueShift, 60, 45, 0.1 + avg * 0.12));
    sphereGrad.addColorStop(1, hsl(200 + hueShift, 70, 40, 0.15 + avg * 0.15));

    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, sphereR, 0, TWO_PI);
    ctx.fill();

    // Sphere edge glow (color-shifting)
    ctx.shadowColor = hsl(270 + hueShift, 80, 65, 0.25 + avg * 0.35);
    ctx.shadowBlur = 25 + avg * 20;
    ctx.strokeStyle = hsl(260 + hueShift, 75, 70, 0.3 + avg * 0.2);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // Latitude lines (color-tinted)
    for (let ring = 1; ring <= 3; ring++) {
      const ringFrac = ring / 4;
      const ellipseW = sphereR * Math.sin(ringFrac * Math.PI);
      const ellipseY = cy + sphereR * Math.cos(ringFrac * Math.PI) * 0.3;
      ctx.strokeStyle = hsl(240 + hueShift + ring * 40, 60, 70, 0.06 + avg * 0.08);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(cx, ellipseY, ellipseW, ellipseW * 0.15, phase * 0.3 * ring, 0, TWO_PI);
      ctx.stroke();
    }

    // Center highlight
    const hlGrad = ctx.createRadialGradient(
      cx - sphereR * 0.15, cy - sphereR * 0.18, 0,
      cx, cy, sphereR * 0.55
    );
    hlGrad.addColorStop(0, `rgba(255, 255, 255, ${0.1 + avg * 0.12})`);
    hlGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hlGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, sphereR * 0.55, 0, TWO_PI);
    ctx.fill();

    animationRef.current = requestAnimationFrame(drawActive);
  }, [getAnalyserNode, setupCanvas]);

  const drawIdle = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { ctx, W, H } = setupCanvas(canvas);
    const cx = W / 2;
    const cy = H / 2;
    const maxR = Math.min(W, H) * 0.46;
    const baseR = maxR * 0.28;

    ctx.clearRect(0, 0, W, H);

    phaseRef.current += 0.005;
    const phase = phaseRef.current;
    const hueShift = phase * 12;

    // Ambient glow (color cycling)
    const glow = ctx.createRadialGradient(cx, cy, baseR * 0.2, cx, cy, baseR * 3);
    glow.addColorStop(0, hsl(260 + hueShift, 70, 55, 0.07));
    glow.addColorStop(0.4, hsl(300 + hueShift, 60, 45, 0.035));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Breathing concentric rings (color-shifted)
    for (let ring = 0; ring < 5; ring++) {
      const breathe = Math.sin(phase * 0.6 + ring * 0.8) * 0.04;
      const ringR = baseR * (1.4 + ring * 0.5 + breathe);
      const opacity = 0.08 - ring * 0.013;
      const ringHue = hueShift + ring * 50;
      ctx.strokeStyle = hsl(ringHue, 60, 60, opacity);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let i = 0; i <= 128; i++) {
        const angle = (i / 128) * TWO_PI;
        const wobble = Math.sin(angle * 5 + phase + ring) * 2 +
                       Math.sin(angle * 3 - phase * 0.7 + ring * 2) * 1.2;
        const r = ringR + wobble;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Idle sphere (color cycling)
    const breatheR = baseR * (1 + Math.sin(phase * 0.5) * 0.04);

    const sphereGrad = ctx.createRadialGradient(
      cx - breatheR * 0.2, cy - breatheR * 0.25, 0,
      cx, cy, breatheR
    );
    sphereGrad.addColorStop(0, hsl(280 + hueShift, 60, 75, 0.14));
    sphereGrad.addColorStop(0.5, hsl(240 + hueShift, 55, 55, 0.08));
    sphereGrad.addColorStop(1, hsl(320 + hueShift, 50, 40, 0.1));

    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, breatheR, 0, TWO_PI);
    ctx.fill();

    // Edge glow
    ctx.shadowColor = hsl(270 + hueShift, 70, 60, 0.15);
    ctx.shadowBlur = 20;
    ctx.strokeStyle = hsl(260 + hueShift, 65, 65, 0.12);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // Latitude lines
    for (let ring = 1; ring <= 3; ring++) {
      const ringFrac = ring / 4;
      const ellipseW = breatheR * Math.sin(ringFrac * Math.PI);
      const ellipseY = cy + breatheR * Math.cos(ringFrac * Math.PI) * 0.3;
      ctx.strokeStyle = hsl(240 + hueShift + ring * 30, 50, 65, 0.05);
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.ellipse(cx, ellipseY, ellipseW, ellipseW * 0.15, phase * 0.12 * ring, 0, TWO_PI);
      ctx.stroke();
    }

    // Highlight
    const hlGrad = ctx.createRadialGradient(
      cx - breatheR * 0.15, cy - breatheR * 0.18, 0,
      cx, cy, breatheR * 0.45
    );
    hlGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    hlGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hlGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, breatheR * 0.45, 0, TWO_PI);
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
