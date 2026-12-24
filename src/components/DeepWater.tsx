"use client";

import { useEffect, useRef } from "react";

/** The whole picture at time `t` (seconds). */
function draw(x: CanvasRenderingContext2D, W: number, H: number, t: number) {
  let g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1c6470");
  g.addColorStop(0.42, "#0f3a36");
  g.addColorStop(1, "#07191a");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(W / 2, -H * 0.1, 0, W / 2, -H * 0.1, H * 0.95);
  g.addColorStop(0, "rgba(150,236,240,0.5)");
  g.addColorStop(1, "rgba(86,202,238,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  // rays of light from the surface
  for (let i = 0; i < 9; i++) {
    const top = W * (0.5 + (i - 4) * 0.075);
    const slant = ((i - 4) * 0.17 + 0.02 * Math.sin(t * 0.3 + i)) * H;
    const half = W * 0.018 * (1 + (i % 3));
    const light = 0.085 * (0.55 + 0.45 * Math.sin(t * 0.45 + i * 1.9));
    g = x.createLinearGradient(0, 0, 0, H * 0.9);
    g.addColorStop(0, `rgba(200,255,250,${light * 2})`);
    g.addColorStop(1, "rgba(200,255,250,0)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(top - half, 0);
    x.lineTo(top + half, 0);
    x.lineTo(top + slant + half * 4, H * 0.9);
    x.lineTo(top + slant - half * 4, H * 0.9);
    x.fill();
  }
}

/**
 * The login pages' background: light falling through deep water. One canvas, so phones repaint a single picture
 * instead of hundreds of parts.
 */
export function DeepWater() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    let W = 0;
    let H = 0;
    const t = 7;
    const paint = () => W && H && draw(x, W, H, t);
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = c.clientWidth;
      H = c.clientHeight;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    };
    const watch = new ResizeObserver(size);
    watch.observe(c);
    size();
    return () => watch.disconnect();
  }, []);

  return <canvas ref={canvas} className="pointer-events-none fixed inset-0 size-full" aria-hidden />;
}
