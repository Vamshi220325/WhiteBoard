import { useEffect, useRef } from "react";

// A full-bleed canvas that leaves a fading rainbow ink trail behind the pointer.
// Purely decorative: it never captures pointer events.
const InkTrail = ({ className }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return undefined;

    const canvas = canvasRef.current;
    const host = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    let points = [];
    let hue = 250;
    let raf = 0;
    let running = false;
    const LIFE = 900; // ms a stroke segment stays visible

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = host.getBoundingClientRect();
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const frame = () => {
      const now = performance.now();
      points = points.filter((p) => now - p.t < LIFE);
      const rect = host.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (b.t - a.t > 80) continue; // pointer lifted / jumped
        const life = 1 - (now - b.t) / LIFE;
        ctx.strokeStyle = `hsla(${b.h}, 90%, 62%, ${life * 0.85})`;
        ctx.lineWidth = 2 + life * 7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      if (points.length) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    };

    const onMove = (e) => {
      const rect = host.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      hue = (hue + 2.5) % 360;
      points.push({ x, y, t: performance.now(), h: hue });
      if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
};

export default InkTrail;
