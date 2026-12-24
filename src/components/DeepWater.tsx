"use client";

import { useEffect, useRef } from "react";

/** The same numbers every time, so the meadow never jumps between visits. */
function rng(seed: number) {
  let s = seed;
  return (a = 0, b = 1) => {
    s = (s * 16807) % 2147483647;
    return a + ((b - a) * s) / 2147483647;
  };
}

const r = rng(11);
const GREENS = ["#8cc556", "#5e9e39", "#2f7d5b", "#3f9a8a", "#a6db6c"];
const BLADES = Array.from({ length: 190 }, (_, i) => {
  const at = r(-0.02, 1.02);
  const edge = Math.abs(at - 0.5) * 2; // tall at the sides, short under the card
  return { at, height: (0.1 + 0.44 * edge ** 1.7) * r(0.45, 1.12), width: r(1.5, 5), lean: r(-0.5, 0.5), phase: r(0, 6), near: r(), color: GREENS[i % GREENS.length]! };
}).sort((a, b) => a.near - b.near);
const BUBBLES = Array.from({ length: 46 }, () => ({ at: r(), start: r(), speed: r(0.03, 0.075), size: r(1.5, 6), phase: r(0, 6) }));
const FISH = [
  { y: 0.3, size: 26, speed: 0.02, start: 0.1 },
  { y: 0.42, size: 17, speed: 0.026, start: 0.16 },
  { y: 0.22, size: 15, speed: -0.022, start: 0.18 },
  { y: 0.56, size: 22, speed: -0.016, start: 0.09 },
  { y: 0.36, size: 13, speed: -0.022, start: 0.24 },
];

/** One line-drawn fish, as on the visiting card. */
function drawFish(x: CanvasRenderingContext2D, px: number, py: number, size: number, dir: number, t: number) {
  const tail = 0.16 * Math.sin(t * 6);
  x.save();
  x.translate(px, py);
  x.scale(dir * size, size);
  x.lineWidth = 2.2 / size;
  x.lineJoin = "round";
  x.strokeStyle = x.fillStyle = "#7fdcf5";
  x.beginPath();
  x.moveTo(1.5, 0);
  x.quadraticCurveTo(0.5, -0.95, -1, -0.05);
  x.lineTo(-1.7, -0.55 + tail);
  x.quadraticCurveTo(-1.45, tail, -1.7, 0.55 + tail);
  x.lineTo(-1, 0.05);
  x.quadraticCurveTo(0.5, 0.95, 1.5, 0);
  x.stroke();
  x.beginPath();
  x.arc(0.95, -0.12, 0.1, 0, 7);
  x.fill();
  x.restore();
}

/** The whole picture at time `t` (seconds); `glow` 0..1 is the extra light after logging in. */
function draw(x: CanvasRenderingContext2D, W: number, H: number, t: number, glow: number) {
  const phone = W < 700;
  let g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1c6470");
  g.addColorStop(0.42, "#0f3a36");
  g.addColorStop(1, "#07191a");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(W / 2, -H * 0.1, 0, W / 2, -H * 0.1, H * 0.95);
  g.addColorStop(0, `rgba(150,236,240,${0.5 + 0.3 * glow})`);
  g.addColorStop(1, "rgba(86,202,238,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  // rays of light from the surface
  for (let i = 0; i < 9; i++) {
    const top = W * (0.5 + (i - 4) * 0.075);
    const slant = ((i - 4) * 0.17 + 0.02 * Math.sin(t * 0.3 + i)) * H;
    const half = W * 0.018 * (1 + (i % 3));
    const light = 0.085 * (0.55 + 0.45 * Math.sin(t * 0.45 + i * 1.9)) + 0.05 * glow;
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

  for (const f of FISH) {
    const at = ((((f.start + t * f.speed) % 1.2) + 1.2) % 1.2) - 0.1; // off one side, back on the other
    drawFish(x, at * W, f.y * H + 10 * Math.sin(t * 0.8 + f.start * 30), f.size * (phone ? 0.7 : 1), Math.sign(f.speed), t + f.start * 20);
  }

  x.lineCap = "round";
  for (const b of BLADES) {
    const px = b.at * W;
    const h = b.height * H * (phone ? 0.6 : 1);
    const sway = (b.lean * 0.35 + 0.13 * Math.sin(t * 0.9 + b.phase + b.at * 5)) * h;
    x.globalAlpha = 0.25 + 0.6 * b.near;
    x.strokeStyle = b.color;
    x.lineWidth = b.width * (0.6 + 0.6 * b.near);
    x.beginPath();
    x.moveTo(px, H + 6);
    x.bezierCurveTo(px, H - h * 0.45, px + sway * 0.35, H - h * 0.7, px + sway, H - h);
    x.stroke();
  }

  x.lineWidth = 1.3;
  x.strokeStyle = "#c6f4fb";
  x.fillStyle = "#ffffffaa";
  for (const b of BUBBLES) {
    const up = (b.start + t * b.speed) % 1;
    const px = b.at * W + 8 * Math.sin(up * 22 + b.phase);
    const py = H * (1.02 - up * 1.05);
    x.globalAlpha = 0.65 * Math.min(1, (1 - up) * 4);
    x.beginPath();
    x.arc(px, py, b.size, 0, 7);
    x.stroke();
    x.beginPath();
    x.arc(px - b.size * 0.35, py - b.size * 0.35, b.size * 0.2, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
}

const FRAME = 1000 / 30; // slow movement: 30 pictures a second look the same as 60 and cost half

/**
 * The login pages' background: light falling through deep water onto swaying grass, with the visiting card's fish and
 * bubbles. All of it is one canvas, so phones repaint a single picture instead of hundreds of parts. It stops while the
 * tab is hidden and stands still for people who ask for less motion. `lit` lets more light in (logged in).
 */
export function DeepWater({ lit = false }: { lit?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const isLit = useRef(lit);
  const redraw = useRef<() => void>(() => {});
  useEffect(() => {
    isLit.current = lit;
    redraw.current();
  }, [lit]);

  useEffect(() => {
    const c = canvas.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let W = 0;
    let H = 0;
    let t = 7;
    let glow = 0;
    let last = 0;
    let raf = 0;
    const paint = () => W && H && draw(x, W, H, t, glow);
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = c.clientWidth;
      H = c.clientHeight;
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME - 2) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      glow += ((isLit.current ? 1 : 0) - glow) * Math.min(1, dt * 6);
      paint();
    };
    const play = () => {
      cancelAnimationFrame(raf);
      if (still.matches) {
        glow = isLit.current ? 1 : 0;
        paint();
      } else if (!document.hidden) raf = requestAnimationFrame(loop);
    };
    redraw.current = () => {
      if (still.matches) play();
    };
    const watch = new ResizeObserver(size);
    watch.observe(c);
    size();
    play();
    document.addEventListener("visibilitychange", play);
    still.addEventListener("change", play);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      document.removeEventListener("visibilitychange", play);
      still.removeEventListener("change", play);
      redraw.current = () => {};
    };
  }, []);

  return <canvas ref={canvas} className="pointer-events-none fixed inset-0 size-full" aria-hidden />;
}
