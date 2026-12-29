// The header and footer logos: the still glasses in the logo file are swapped for the live 3D CD glasses
// from section 2, which turn gently and follow the pointer. Without this script the still logo stays.
import { drawGlasses } from './cd-glasses';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Where the glasses sit in the 1248 x 157 logo file: their middle, and logo units per 3D unit
const MID_X = 152, MID_Y = 78.5, UNIT = 10 / 0.132;

let mx = 0, my = 0, raf = 0;
const marks = [...document.querySelectorAll<HTMLElement>('[data-logo]')].flatMap((mark) => {
  const img = mark.querySelector('img'), canvas = mark.querySelector('canvas'), ctx = canvas?.getContext('2d');
  if (!img || !canvas || !ctx || !mark.dataset.text) return [];
  return [{ mark, img, canvas, ctx, text: mark.dataset.text, yaw: -0.2, pitch: 0.1, seen: false, w: 0, h: 0 }];
});
type Mark = (typeof marks)[number];

const size = (m: Mark) => {
  const d = Math.min(devicePixelRatio || 1, 2);
  // sized from the logo itself (34% x 180% of it, as in the CSS), never from the canvas, so it cannot feed back on itself
  m.w = m.mark.clientWidth * 0.34; m.h = m.mark.clientHeight * 1.8;
  m.canvas.style.width = `${m.w}px`; m.canvas.style.height = `${m.h}px`;
  m.canvas.width = Math.round(m.w * d); m.canvas.height = Math.round(m.h * d);
  m.ctx.setTransform(d, 0, 0, d, 0, 0);
};

const draw = (m: Mark, ms: number) => {
  const t = ms / 1000;
  m.yaw += (-0.2 + Math.sin(t * 0.5) * 0.12 + mx * 0.24 - m.yaw) * 0.06;
  m.pitch += (0.1 + Math.sin(t * 0.37) * 0.08 + my * 0.2 - m.pitch) * 0.06;
  const s = m.mark.clientWidth / 1248; // layout sizes, so the glasses stay put in their canvas while the logo is scaled or turned
  m.ctx.clearRect(0, 0, m.w, m.h);
  drawGlasses(m.ctx, m.img.offsetLeft - m.canvas.offsetLeft + MID_X * s, m.img.offsetTop - m.canvas.offsetTop + MID_Y * s, UNIT * s, m.yaw, m.pitch, t, calm);
};

const loop = (ms: number) => {
  marks.forEach((m) => m.seen && draw(m, ms));
  raf = marks.some((m) => m.seen) ? requestAnimationFrame(loop) : 0;
};

marks.forEach((m) => {
  // swap to the lettering-only file once it has loaded, so the logo never shows without its glasses
  const text = new Image();
  text.onload = () => {
    m.img.src = m.text;
    m.mark.classList.add('is-live');
    size(m); draw(m, performance.now());
    new ResizeObserver(() => { size(m); draw(m, performance.now()); }).observe(m.mark);
    new IntersectionObserver(([e]) => {
      m.seen = e.isIntersecting;
      if (m.seen && !raf && !calm) raf = requestAnimationFrame(loop);
    }).observe(m.mark);
  };
  text.src = m.text;
});
if (!calm) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
