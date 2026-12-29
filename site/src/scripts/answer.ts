// Section 2: words light up with scroll, and a canvas draws the 3D "CD" glasses (the lines behind are in web.ts).
const stage = document.querySelector<HTMLElement>('.poster');
const canvas = stage?.querySelector<HTMLCanvasElement>('.poster-bg');
const mark = stage?.querySelector<HTMLElement>('.poster-mark');
const line = stage?.querySelector<HTMLElement>('.say');
import { drawGlasses } from './cd-glasses';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (stage && canvas && mark && line) {
  const words = [...line.querySelectorAll<HTMLElement>('span')];
  const light = () => {
    const r = line.getBoundingClientRect();
    const from = innerHeight * 0.88;
    const to = innerHeight * 0.45;
    const p = calm ? 1 : (from - r.top) / (from - to + r.height);
    words.forEach((w, i) => w.classList.toggle('on', p * words.length > i));
  };
  line.classList.add('is-live');
  light();
  addEventListener('scroll', light, { passive: true });
  addEventListener('resize', light);

  const ctx = canvas.getContext('2d')!;

  let W = 0, H = 0, mx = 0, my = 0, yaw = -0.42, pitch = 0.12, visible = false, raf = 0;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    canvas.width = W * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };

  const draw = (ms: number) => {
    const t = ms / 1000;
    ctx.clearRect(0, 0, W, H);

    const s = stage.getBoundingClientRect();
    const m = mark.getBoundingClientRect();
    const k = Math.min(m.width / 4.2, m.height / 2.2);
    const cx = m.left - s.left + m.width / 2 - k * 0.12; // the far arm reaches out to the right
    const cy = m.top - s.top + m.height / 2;
    yaw += (-0.2 + Math.sin(t * 0.5) * 0.12 + mx * 0.24 - yaw) * 0.06;
    pitch += (0.1 + Math.sin(t * 0.37) * 0.08 + my * 0.2 - pitch) * 0.06;
    drawGlasses(ctx, cx, cy, k, yaw, pitch, t, calm);
  };

  const loop = (ms: number) => { light(); draw(ms); raf = visible && !calm ? requestAnimationFrame(loop) : 0; };
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(stage);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf && !calm) raf = requestAnimationFrame(loop);
  }).observe(stage);
  if (!calm) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
}
