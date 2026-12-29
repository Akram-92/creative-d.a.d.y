// The page background: one web of thin drifting lines, fixed behind every section of the homepage.
const canvas = document.querySelector<HTMLCanvasElement>('[data-web]');
const ctx = canvas?.getContext('2d');

if (canvas && ctx) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const backdrop = document.querySelector<HTMLElement>('[data-backdrop]'); // hidden while the camera is inside the studio
  const count = innerWidth < 700 ? 16 : 24;
  const nodes = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * 1.2 - 0.1, y: Math.random() * 1.2 - 0.1,
    a: Math.random() * 6.28, to: [(i * 7 + 5) % count, (i * 11 + 3) % count],
  }));
  let W = 0, H = 0, last = 0;

  const draw = (ms: number) => {
    const t = ms / 1000;
    ctx.clearRect(0, 0, W, H);
    const at = nodes.map((n) => [(n.x + Math.sin(t * 0.08 + n.a) * 0.05) * W, (n.y + Math.cos(t * 0.07 + n.a) * 0.05) * H]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(200,200,200,.11)';
    ctx.beginPath();
    nodes.forEach((n, i) => n.to.forEach((k) => { ctx.moveTo(at[i][0], at[i][1]); ctx.lineTo(at[k][0], at[k][1]); }));
    ctx.stroke();
    ctx.fillStyle = 'rgba(205,255,26,.55)';
    at.forEach(([x, y]) => ctx.fillRect(x - 1, y - 1, 2, 2));
  };

  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    draw(calm ? 0 : performance.now());
  }).observe(canvas);

  // the drift is slow, so 30 frames a second is plenty
  const loop = (ms: number) => {
    requestAnimationFrame(loop);
    if (ms - last < 32 || backdrop?.style.visibility === 'hidden') return;
    last = ms; draw(ms);
  };
  if (!calm) requestAnimationFrame(loop);
}
