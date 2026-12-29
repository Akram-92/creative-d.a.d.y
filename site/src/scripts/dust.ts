// Turns the opening's last frame into dust. The frame is drawn onto a canvas, cut into small squares, and each square
// comes loose in turn, nearest the header logo first. The bright ones fly off as pixels and are sucked into the lenses
// of the logo's glasses. GSAP moves the clock: call draw(seconds).
const LOOSE = 1.25; // seconds for the crumbling to cross the screen
const LIFE = 1.35; // the longest a speck flies
export const DUST_TIME = LOOSE + LIFE;

const BG = '#0b0b0b';
const css = (el: Element) => getComputedStyle(el);

// Draw the wall of shapes and the name exactly where they stand, even if the opening was skipped halfway
function picture(c: CanvasRenderingContext2D, night: HTMLElement, scaleOf: (el: Element, p: string) => number) {
  c.fillStyle = BG;
  c.fillRect(0, 0, innerWidth, innerHeight);

  night.querySelectorAll<HTMLElement>('[data-tile]:not(.watch)').forEach((tile) => {
    const q = tile.getBoundingClientRect(), s = scaleOf(tile, 'scaleX');
    const shape = tile.firstElementChild as HTMLElement, w = parseFloat(css(tile).width) * 0.86 * s, r = w / 2;
    if (s <= 0 || q.bottom < 0 || q.top > innerHeight) return;
    c.save();
    c.translate((q.left + q.right) / 2, (q.top + q.bottom) / 2);
    const kind = (k: string) => tile.classList.contains(k);
    const turn = scaleOf(tile, 'rotation') + (kind('diamond') ? 45 : parseFloat(tile.style.getPropertyValue('--r')) || 0);
    c.rotate((turn * Math.PI) / 180);
    c.fillStyle = c.strokeStyle = css(tile).color;
    c.beginPath();
    if (kind('half')) c.arc(-r / 2, 0, r, -Math.PI / 2, Math.PI / 2);
    else if (kind('quarter')) { c.moveTo(r, r); c.arc(r, r, w, Math.PI, Math.PI * 1.5); }
    else if (kind('diamond')) c.rect(-r * 0.68, -r * 0.68, w * 0.68, w * 0.68);
    else if (kind('ring')) { c.lineWidth = parseFloat(css(shape).borderTopWidth) * s; c.arc(0, 0, r - c.lineWidth / 2, 0, 7); c.stroke(); c.beginPath(); }
    else c.arc(0, 0, kind('blank') ? r * 0.22 : r, 0, 7);
    c.fill();
    if (kind('eye')) { c.fillStyle = BG; c.beginPath(); c.arc(0, 0, w * 0.25, 0, 7); c.fill(); }
    c.restore();
  });

  const texts = document.createTreeWalker(night.querySelector('[data-name]')!, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (texts.nextNode()) {
    const node = texts.currentNode as Text, el = node.parentElement!, holder = el.closest<HTMLElement>('[data-a], [data-b], [data-w]');
    if (!holder || !node.data.trim()) continue;
    range.selectNodeContents(node);
    const q = range.getBoundingClientRect(), look = css(el), sx = scaleOf(holder, 'scaleX'), sy = scaleOf(holder, 'scaleY');
    if (!q.width || !q.height) continue;
    c.save();
    c.globalAlpha = Number(css(holder).opacity);
    c.fillStyle = look.color;
    c.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
    if ('letterSpacing' in c) c.letterSpacing = look.letterSpacing === 'normal' ? '0px' : look.letterSpacing;
    c.translate(q.left, q.top);
    c.scale(sx, sy);
    const word = node.data.trim(), m = c.measureText(word);
    c.fillText(look.textTransform === 'uppercase' ? word.toUpperCase() : word, 0, m.fontBoundingBoxAscent);
    c.restore();
  }
  night.querySelectorAll<HTMLElement>('[data-w] > i').forEach((line) => {
    const q = line.getBoundingClientRect();
    c.globalAlpha = Number(css(line.parentElement!).opacity);
    c.fillStyle = css(line).color;
    c.fillRect(q.left, q.top, q.width, q.height);
    c.globalAlpha = 1;
  });
}

export type Spot = { x: number; y: number };
export function dust(night: HTMLElement, lenses: Spot[], scaleOf: (el: Element, p: string) => number) {
  const W = night.clientWidth, H = night.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  const make = (scale: number) => {
    const el = document.createElement('canvas');
    el.width = Math.round(W * scale); el.height = Math.round(H * scale);
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    return { el, c: el.getContext('2d')! };
  };
  const wall = make(dpr), air = make(1); // the part still standing, and the specks in flight
  wall.c.scale(dpr, dpr);
  picture(wall.c, night, scaleOf);
  wall.c.setTransform(1, 0, 0, 1, 0, 0);

  // Squares are whole device pixels, so wiping them leaves no hairlines; big screens get bigger squares, not more of them
  const px = Math.round(Math.max(5, Math.sqrt((W * H) / 16000)) * dpr), size = px / dpr;
  const cols = Math.ceil(wall.el.width / px), rows = Math.ceil(wall.el.height / px);
  const small = document.createElement('canvas');
  small.width = cols; small.height = rows;
  const s = small.getContext('2d', { willReadFrequently: true })!;
  s.imageSmoothingQuality = 'high';
  s.drawImage(wall.el, 0, 0, cols * px, rows * px, 0, 0, cols, rows);
  const seen = s.getImageData(0, 0, cols, rows).data;

  // Bright squares keep their colour. The black ground would be invisible in flight, so a few of its squares
  // light up in brand colours and the rest just go.
  const paint = ['#ffffff', '#cdff1a', '#4338ca', '#818cf8'];
  const pick = (r: number, g: number, b: number) => {
    if (r + g + b > 330) return b > g * 0.75 ? 0 : 1;
    if (b > r * 1.6 && b > 50) return Math.random() < 0.6 ? 2 : 3;
    const n = Math.random();
    return n < 0.09 ? 1 : n < 0.2 ? 2 : n < 0.26 ? 3 : -1;
  };
  type Cell = { x: number; y: number; at: number; life: number; to: Spot; far: number; angle: number; twist: number; puff: number };
  const cells: Cell[] = [], specks: Cell[][] = paint.map(() => []);
  const mid = { x: (lenses[0].x + lenses[1].x) / 2, y: (lenses[0].y + lenses[1].y) / 2 };
  const longest = Math.hypot(Math.max(mid.x, W - mid.x), Math.max(mid.y, H - mid.y));
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const u = col / cols, v = row / rows, i = (row * cols + col) * 4;
    const x = (col + 0.5) * size, y = (row + 0.5) * size, away = Math.hypot(x - mid.x, y - mid.y) / longest;
    // the front spreads out from the glasses; it wanders, and frays at the edge
    const wander = Math.sin(v * 9 + u * 5) * 0.04 + Math.sin(v * 23 + u * 17) * 0.025 + Math.random() ** 2 * 0.22;
    const at = away < 0.06 ? 0 : LOOSE * Math.min(1, Math.max(0, away * 0.72 + wander));
    const to = lenses[Math.random() < 0.5 ? 0 : 1];
    const cell: Cell = {
      x, y, at, life: LIFE * (0.5 + away * 0.3 + Math.random() * 0.2), to,
      far: Math.hypot(x - to.x, y - to.y), angle: Math.atan2(y - to.y, x - to.x), twist: Math.random() * 0.9 - 0.25, puff: (Math.random() - 0.3) * 46,
    };
    cells.push(cell);
    const colour = pick(seen[i], seen[i + 1], seen[i + 2]);
    if (colour >= 0) specks[colour].push(cell);
  }
  cells.sort((a, b) => a.at - b.at);
  specks.forEach((list) => list.sort((a, b) => a.at - b.at));

  let gone = 0;
  const from = specks.map(() => 0); // specks before this index have finished
  return {
    layers: [wall.el, air.el],
    draw(now: number) {
      for (; gone < cells.length && cells[gone].at <= now; gone++) wall.c.clearRect((cells[gone].x / size - 0.5) * px, (cells[gone].y / size - 0.5) * px, px, px);
      air.c.clearRect(0, 0, W, H);
      specks.forEach((list, k) => {
        air.c.fillStyle = paint[k];
        while (from[k] < list.length && list[from[k]].at + LIFE < now) from[k]++;
        for (let n = from[k]; n < list.length && list[n].at <= now; n++) {
          const d = list[n], t = (now - d.at) / d.life;
          if (t >= 1) continue;
          // shaken loose first, then pulled in along a curl, faster and smaller the closer it gets
          const pull = t ** 1.9, r = d.far * (1 - pull) + d.puff * Math.sin(Math.PI * t), a = d.angle + d.twist * pull, w = Math.max(1.5, size * (1 - 0.85 * pull));
          air.c.fillRect(d.to.x + Math.cos(a) * r - w / 2, d.to.y + Math.sin(a) * r - w / 2, w, w);
        }
      });
    },
  };
}
