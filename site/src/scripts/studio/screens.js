// What each monitor shows. Every screen is a plain 2D canvas drawn from one number, p (0 to 1),
// so scroll position alone decides the picture. The same sample client page is designed,
// then built, then promoted.

const C = {
  navy: '#0b0b0b', navy2: '#161616', line: '#2e2e2e', lime: '#cdff1a', violet: '#4338ca', soft: '#818cf8',
  white: '#ffffff', mist: '#f2f2f2', grey: '#d5d3e6', greyD: '#a7a5c0',
  // sample client: Halfmoon Coffee
  cream: '#fff1dd', coral: '#ff6246', plum: '#35153f', butter: '#ffc95c',
};
const FONT = 'Figtree, Arial, sans-serif';
const MONO = 'Consolas, Menlo, monospace';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const pop = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);

function rr(c, x, y, w, h, r, fill, stroke, lw = 2) {
  c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function txt(c, s, x, y, size, weight = 500, fill = C.navy, align = 'left', font = FONT) {
  c.font = `${weight} ${size}px ${font}`; c.fillStyle = fill; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fillStyle = fill; c.fill(); }
function scaled(c, cx, cy, k, fn) {
  if (k <= 0.001) return;
  c.save(); c.translate(cx, cy); c.scale(k, k); c.translate(-cx, -cy); fn(); c.restore();
}
function cursor(c, x, y, label, bg = C.lime, fg = C.navy) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); c.lineTo(8, 23); c.lineTo(20, 23); c.closePath();
  c.fillStyle = bg; c.strokeStyle = C.navy; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.fill();
  if (label) {
    c.font = `800 18px ${FONT}`; const w = c.measureText(label).width + 26;
    rr(c, 18, 28, w, 34, 17, bg, C.navy, 2); txt(c, label, 31, 46, 18, 800, fg);
  }
  c.restore();
}

// A coffee cup seen from the side, with a half moon behind it
function cup(c, x, y, s, t = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  disc(c, 0, 0, 100, C.coral);
  c.beginPath(); c.arc(0, 0, 100, -Math.PI / 2, Math.PI / 2); c.fillStyle = C.butter; c.fill();
  c.strokeStyle = C.cream; c.lineWidth = 9; c.lineCap = 'round';
  for (let i = -1; i < 2; i++) {
    c.beginPath();
    for (let j = 0; j <= 12; j++) {
      const yy = -32 - j * 4, xx = i * 24 + Math.sin(j * 0.55 + t * 6 + i) * 6;
      j ? c.lineTo(xx, yy) : c.moveTo(xx, yy);
    }
    c.stroke();
  }
  c.beginPath(); c.ellipse(0, 72, 78, 12, 0, 0, 7); c.fillStyle = C.plum; c.fill();
  c.beginPath(); c.arc(58, 22, 22, 0, 7); c.strokeStyle = C.white; c.lineWidth = 12; c.stroke();
  c.beginPath(); c.moveTo(-58, -14); c.lineTo(58, -14); c.bezierCurveTo(58, 44, 34, 68, 0, 68); c.bezierCurveTo(-34, 68, -58, 44, -58, -14);
  c.fillStyle = C.white; c.fill();
  c.beginPath(); c.ellipse(0, -14, 58, 11, 0, 0, 7); c.fillStyle = C.plum; c.fill();
  c.restore();
}

// ---------- the client page, drawn at 800 x 620 (or 300 x 620 for mobile) ----------
// k[i]: how far each part has arrived; s: 0 wireframe, 1 finished look
const PARTS = { nav: 0, head: 1, sub: 2, cta: 3, pic: 4, cards: 5 };
function sitePage(c, x, y, scale, k, s, mobile = false) {
  const W = mobile ? 300 : 800, H = 620;
  const K = (n) => clamp(k[PARTS[n]]);
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.beginPath(); c.roundRect(0, 0, W, H, 10); c.clip();
  c.fillStyle = C.white; c.fillRect(0, 0, W, H);
  if (s > 0) { c.globalAlpha = s; c.fillStyle = C.cream; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  const both = (wire, done) => {
    if (s < 1) { c.save(); c.globalAlpha *= 1 - s; wire(); c.restore(); }
    if (s > 0) { c.save(); c.globalAlpha *= s; done(); c.restore(); }
  };
  const bar = (bx, by, bw, bh = 16, f = C.grey) => rr(c, bx, by, bw, bh, 6, f);
  const P = mobile ? 22 : 40;

  scaled(c, W / 2, 34, K('nav'), () => both(
    () => { bar(P, 26, 100); if (!mobile) { bar(W - 330, 28, 56, 12); bar(W - 256, 28, 56, 12); } rr(c, W - P - 90, 18, 90, 32, 16, C.greyD); },
    () => {
      disc(c, P + 12, 34, 12, C.coral); c.beginPath(); c.arc(P + 12, 34, 12, -1.57, 1.57); c.fillStyle = C.plum; c.fill();
      txt(c, 'Halfmoon', P + 32, 35, 20, 900, C.plum);
      if (!mobile) { txt(c, 'Beans', W - 300, 35, 16, 700, C.plum); txt(c, 'Visit', W - 226, 35, 16, 700, C.plum); }
      rr(c, W - P - 90, 18, 90, 32, 16, C.plum); txt(c, 'Order', W - P - 45, 35, 15, 800, C.cream, 'center');
    }));
  const hy = mobile ? 92 : 128, hs = mobile ? 36 : 60, hl = mobile ? 36 : 58;
  scaled(c, P, hy + 60, K('head'), () => both(
    () => { bar(P, hy - 16, mobile ? 220 : 340, hs * 0.62); bar(P, hy - 16 + hl, mobile ? 240 : 300, hs * 0.62); bar(P, hy - 16 + hl * 2, mobile ? 150 : 220, hs * 0.62); },
    () => ['Fresh coffee', 'on your step', 'by Monday'].forEach((l, i) => { c.letterSpacing = '-2px'; txt(c, l, P - 2, hy + i * hl, hs, 900, i === 2 ? C.coral : C.plum); c.letterSpacing = '0px'; })));
  const sy = mobile ? 208 : 304;
  scaled(c, P, sy + 12, K('sub'), () => both(
    () => { bar(P, sy, mobile ? 230 : 300, 11); bar(P, sy + 22, mobile ? 180 : 250, 11); },
    () => { txt(c, 'Roasted Friday, posted Saturday.', P, sy + 4, mobile ? 15 : 19, 500, C.plum); txt(c, 'Pause or skip whenever you like.', P, sy + 28, mobile ? 15 : 19, 500, C.plum); }));
  const cy = mobile ? 256 : 356;
  scaled(c, P + 85, cy + 24, K('cta'), () => both(
    () => rr(c, P, cy, 170, 48, 24, C.greyD),
    () => { rr(c, P, cy, 190, 48, 24, C.coral); txt(c, 'Start my box', P + 95, cy + 25, 18, 900, C.plum, 'center'); }));
  const ix = mobile ? 150 : 590, iy = mobile ? 402 : 236, ir = mobile ? 78 : 142;
  scaled(c, ix, iy, K('pic'), () => both(
    () => { rr(c, ix - ir, iy - ir, ir * 2, ir * 2, 10, '#eceaf6', C.greyD); c.beginPath(); c.moveTo(ix - ir, iy - ir); c.lineTo(ix + ir, iy + ir); c.moveTo(ix + ir, iy - ir); c.lineTo(ix - ir, iy + ir); c.stroke(); },
    () => cup(c, ix, iy, ir / 100)));
  const n = mobile ? 2 : 3, cw = (W - P * 2 - (n - 1) * 20) / n, ky = mobile ? 505 : 446;
  for (let i = 0; i < n; i++) {
    const kk = pop(clamp(K('cards') * 2 - i * 0.4));
    scaled(c, P + i * (cw + 20) + cw / 2, ky + 70, kk, () => {
      const X = P + i * (cw + 20);
      both(
        () => { rr(c, X, ky, cw, 140, 12, '#eceaf6', C.grey); bar(X + 16, ky + 100, cw * 0.5, 12); },
        () => {
          rr(c, X, ky, cw, 140, 12, [C.plum, C.butter, C.coral][i]);
          const f = [C.cream, C.plum, C.plum][i];
          c.beginPath(); c.ellipse(X + cw - 44, ky + 46, 20, 29, 0.5, 0, 7); c.fillStyle = f; c.fill();
          c.beginPath(); c.moveTo(X + cw - 56, ky + 70); c.quadraticCurveTo(X + cw - 36, ky + 48, X + cw - 31, ky + 22); c.strokeStyle = [C.plum, C.butter, C.coral][i]; c.lineWidth = 4; c.stroke();
          txt(c, ['Dark', 'House', 'Bright'][i], X + 16, ky + 106, mobile ? 19 : 24, 900, f);
        });
    });
  }
  c.restore();
}

// ---------- 1. designer: wireframe, then colour and type, then handoff ----------
export function drawDesign(c, p) {
  c.fillStyle = '#e6e2fb'; c.fillRect(0, 0, 1600, 1000);
  c.fillStyle = '#d4d4d4';
  for (let x = 290; x < 1320; x += 34) for (let y = 90; y < 1000; y += 34) c.fillRect(x, y, 3, 3);

  const names = ['nav', 'head', 'sub', 'cta', 'pic', 'cards'];
  const k = names.map((_, i) => pop(clamp((p - i * 0.055) / 0.07)));
  const s = seg(p, 0.42, 0.62), hand = seg(p, 0.72, 0.86);
  const sc = lerp(1.16, 0.86, hand), bx = lerp(340, 312, hand), by = lerp(170, 250, hand);
  txt(c, 'Desktop', bx, by - 22, 20, 700, C.violet);
  c.shadowColor = 'rgba(0,0,0,.22)'; c.shadowBlur = 40; c.shadowOffsetY = 14;
  rr(c, bx, by, 800 * sc, 620 * sc, 10, C.white); c.shadowColor = 'transparent';
  sitePage(c, bx, by, sc, k, s);
  if (hand > 0) {
    c.save(); c.globalAlpha = hand; c.translate((1 - hand) * 90, 0);
    txt(c, 'Phone', 1036, by - 22, 20, 700, C.violet);
    sitePage(c, 1036, by, 0.86, [1, 1, 1, 1, 1, 1], 1, true); c.restore();
  }

  // top bar
  c.fillStyle = C.white; c.fillRect(0, 0, 1600, 72); c.fillStyle = C.grey; c.fillRect(0, 71, 1600, 2);
  ['#ff6246', '#ffc95c', '#4ad295'].forEach((f, i) => disc(c, 34 + i * 26, 36, 8, f));
  txt(c, 'Halfmoon Coffee, landing page', 800, 37, 22, 800, C.navy, 'center');
  rr(c, 1440, 14, 130, 44, 22, C.violet); txt(c, 'Share', 1505, 37, 19, 800, C.white, 'center');
  // layers
  c.fillStyle = C.white; c.fillRect(0, 73, 270, 927);
  txt(c, 'Layers', 28, 112, 20, 900);
  const active = Math.min(5, Math.floor(p / 0.055));
  ['Navigation', 'Headline', 'Intro', 'Button', 'Picture', 'Products'].forEach((l, i) => {
    const on = k[i] > 0; const y = 160 + i * 52;
    if (p < 0.4 && i === active) rr(c, 14, y - 23, 242, 46, 10, '#e6e6e6');
    c.globalAlpha = on ? 1 : 0.3; rr(c, 30, y - 9, 18, 18, 4, null, C.violet, 3); txt(c, l, 64, y + 1, 20, 600); c.globalAlpha = 1;
  });
  // properties
  c.fillStyle = C.white; c.fillRect(1330, 73, 270, 927);
  txt(c, 'Color', 1358, 112, 20, 900);
  [C.cream, C.coral, C.plum, C.butter].forEach((f, i) => {
    const g = pop(clamp((p - 0.38 - i * 0.03) / 0.06));
    rr(c, 1358 + i * 55, 140, 44, 44, 12, '#f0eefa', C.grey);
    scaled(c, 1380 + i * 55, 162, g, () => rr(c, 1358 + i * 55, 140, 44, 44, 12, f, 'rgba(0,0,0,.14)'));
  });
  txt(c, 'Type', 1358, 236, 20, 900);
  rr(c, 1358, 260, 214, 96, 14, C.mist); txt(c, 'Aa', 1376, 310, 60, 900, s > 0.1 ? C.plum : C.greyD); txt(c, 'Figtree Black', 1466, 310, 15, 700);
  txt(c, 'Spacing', 1358, 404, 20, 900);
  [0.7, 0.45, 0.85].forEach((v, i) => { rr(c, 1358, 432 + i * 36, 214, 10, 5, '#e6e3f5'); const w = 214 * lerp(0.2, v, seg(p, 0.1 + i * 0.15, 0.4 + i * 0.15)); rr(c, 1358, 432 + i * 36, w, 10, 5, C.violet); disc(c, 1358 + w, 437 + i * 36, 11, C.violet); });
  if (hand > 0) {
    c.globalAlpha = hand; rr(c, 1350, 900, 230, 64, 32, C.lime); txt(c, 'Ready to build', 1465, 933, 22, 900, C.navy, 'center'); c.globalAlpha = 1;
  }

  // selection box and cursor follow the work
  const box = [[0, 0, 800, 68], [30, 92, 370, 182], [30, 292, 320, 56], [34, 350, 180, 60], [442, 88, 296, 296], [34, 440, 732, 152]];
  const at = (b, f) => [bx + (b[0] + b[2] * f) * sc, by + (b[1] + b[3] * f) * sc];
  let cx, cy;
  if (p < 0.4) {
    const b = box[active], t = seg(p, active * 0.055, active * 0.055 + 0.045);
    c.strokeStyle = C.violet; c.lineWidth = 4; const [X, Y] = at(b, 0); c.strokeRect(X, Y, b[2] * sc, b[3] * sc);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([u, v]) => rr(c, X + u * b[2] * sc - 7, Y + v * b[3] * sc - 7, 14, 14, 3, C.white, C.violet, 3));
    const a = at(box[Math.max(0, active - 1)], 0.98), z = at(b, 0.98); cx = lerp(a[0], z[0], t); cy = lerp(a[1], z[1], t);
    const go = seg(p, 0.34, 0.4); cx = lerp(cx, 1400, go); cy = lerp(cy, 170, go);
  } else {
    const a = seg(p, 0.4, 0.5), b = seg(p, 0.5, 0.6), d = seg(p, 0.84, 0.94);
    cx = lerp(lerp(lerp(1400, 1540, a), 1400, b), 1490, d); cy = lerp(lerp(lerp(170, 170, a), 320, b), 925, d);
  }
  cursor(c, cx, cy, 'Designer');
}

// ---------- 2. developer: code on the left, the page appearing on the right ----------
const K1 = '#ff8f7d', K2 = C.lime, K3 = '#bdbdbd', K4 = '#ffffff', K5 = '#9a9a9a';
const CODE = [
  [['// Halfmoon landing page', K5]],
  [['import ', K1], ['{ Nav, Box, Order }', K4], [' from ', K1], ["'./parts'", K2]],
  [],
  [['export default function ', K1], ['Page', K3], ['() {', K4]],
  [['  return ', K1], ['(', K4]],
  [['    <main ', K3], ['className', K4], ['=', K1], ['"page"', K2], ['>', K3]],
  [['      <Nav ', K3], ['links', K4], ['=', K1], ['{links}', K4], [' />', K3]],
  [['      <h1>', K3], ['Fresh coffee on', K4]],
  [['        your step by Monday', K4], ['</h1>', K3]],
  [['      <p>', K3], ['Roasted Friday...', K4], ['</p>', K3]],
  [['      <Order ', K3], ['sendTo', K4], ['=', K1], ['"crm"', K2], [' />', K3]],
  [['      <Cup ', K3], ['steam', K4], [' priority', K4], [' />', K3]],
  [['      {beans.map(', K4], ['bean', K1], [' => (', K4]],
  [['        <Box ', K3], ['key', K4], ['=', K1], ['{bean.id}', K4], [' />', K3]],
  [['      ))}', K4]],
  [['    </main>', K3]],
  [['  )', K4]],
  [['}', K4]],
];
const LEN = CODE.map((l) => l.reduce((n, [s]) => n + s.length, 0) + 1);
const TOTAL = LEN.reduce((a, b) => a + b, 0);

export function drawCode(c, p) {
  c.fillStyle = C.navy; c.fillRect(0, 0, 1600, 1000);
  c.fillStyle = '#0a0b20'; c.fillRect(0, 0, 1600, 64); c.fillRect(0, 64, 64, 936);
  ['#ff6246', '#ffc95c', '#4ad295'].forEach((f, i) => disc(c, 30 + i * 26, 32, 8, f));
  rr(c, 130, 12, 170, 52, [12, 12, 0, 0], C.navy); txt(c, 'Page.jsx', 160, 39, 21, 700, C.white);
  txt(c, 'Order.jsx', 336, 39, 21, 600, K5);
  [0, 1, 2, 3].forEach((i) => rr(c, 20, 96 + i * 58, 26, 26, 7, null, i ? '#4a4a4a' : C.lime, 4));

  let left = Math.floor(TOTAL * clamp(p / 0.46)); let line = 0;
  c.font = `500 23px ${MONO}`; const cw = c.measureText('m').width;
  for (let i = 0; i < CODE.length; i++) {
    const y = 108 + i * 46; if (left <= 0 && i) break; line = i;
    txt(c, String(i + 1), 106, y, 19, 500, '#666666', 'right', MONO);
    let x = 130, n = Math.min(left, LEN[i]);
    for (const [s, f] of CODE[i]) { const part = s.slice(0, Math.max(0, n)); txt(c, part, x, y, 23, 500, f, 'left', MONO); x += part.length * cw; n -= s.length; }
    if (left < LEN[i] || i === CODE.length - 1) { c.fillStyle = C.lime; c.fillRect(x + 2, y - 15, 4, 30); }
    left -= LEN[i];
  }

  // live preview: each part shows up when its line of code is written
  const done = p >= 0.46, at = [6, 8, 9, 10, 11, 13];
  const k = at.map((l) => (done ? 1 : line > l ? 1 : line === l ? 0.6 : 0)).map((v, i) => (done ? 1 : v * pop(clamp((p / 0.46 * CODE.length - at[i]) / 1.6))));
  c.fillStyle = C.line; c.fillRect(800, 64, 800, 936);
  const m = seg(p, 0.5, 0.6) - seg(p, 0.66, 0.74); // squeeze to a phone and back
  const w = lerp(740, 300 * 1.1, m), x0 = 1200 - w / 2;
  rr(c, x0 - 8, 96, w + 16, 700, 16, '#0a0b20');
  ['#ff6246', '#ffc95c', '#4ad295'].forEach((f, i) => disc(c, x0 + 18 + i * 20, 120, 6, f));
  rr(c, x0 + 84, 106, w - 110, 28, 14, C.navy2); txt(c, 'localhost:3000', x0 + 104, 121, 15, 600, '#cccccc');
  c.save(); c.beginPath(); c.roundRect(x0, 144, w, 644, 8); c.clip(); c.fillStyle = C.white; c.fillRect(x0, 144, w, 644);
  if (m > 0.5) sitePage(c, x0, 144, 1.1, [1, 1, 1, 1, 1, 1], 1, true);
  else { c.fillStyle = C.cream; c.globalAlpha = clamp(k[0]); c.fillRect(x0, 144, w, 644); c.globalAlpha = 1; sitePage(c, x0, 144, w / 800, k, clamp(k[0])); }
  c.restore();
  if (m > 0.02) { c.globalAlpha = clamp(m * 2); rr(c, 1120, 822, 160, 44, 22, C.lime); txt(c, `${Math.round(lerp(1280, 375, m))} px`, 1200, 845, 21, 900, C.navy, 'center'); c.globalAlpha = 1; }

  // terminal
  const t = seg(p, 0.74, 0.8);
  if (t > 0) {
    c.save(); c.translate(0, (1 - t) * 330); rr(c, 64, 670, 1536, 332, [20, 20, 0, 0], '#05061a', C.lime, 3);
    txt(c, 'Terminal', 100, 706, 20, 800, C.white);
    [['$ npm run build', C.white], ['\u2713 page built', C.lime], ['\u2713 test lead sent from the form', C.lime], ['\u2713 lead arrived in the CRM', C.lime], ['\u2713 live on the staging link', C.lime]]
      .forEach(([s, f], i) => { const q = clamp((p - 0.8 - i * 0.035) / 0.03); txt(c, s.slice(0, Math.ceil(s.length * q)), 100, 756 + i * 46, 27, 600, f, 'left', MONO); });
    c.restore();
  }
}

// ---------- 3. social: the month fills up, then one post is scheduled ----------
function postArt(c, x, y, w, h, i) {
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, Math.min(12, w * 0.1)); c.clip();
  const bg = [C.coral, C.plum, C.butter, C.cream][i % 4]; c.fillStyle = bg; c.fillRect(x, y, w, h);
  const r = Math.min(w, h) * 0.36;
  if (i % 4 === 0) { disc(c, x + w / 2, y + h / 2, r, C.cream); disc(c, x + w / 2 + r * 0.4, y + h / 2 - r * 0.1, r * 0.85, C.coral); }
  else if (i % 4 === 1) cup(c, x + w / 2, y + h / 2, r / 100);
  else if (i % 4 === 2) { c.letterSpacing = '-1px'; txt(c, 'Monday', x + w / 2, y + h * 0.4, w * 0.2, 900, C.plum, 'center'); txt(c, 'box', x + w / 2, y + h * 0.62, w * 0.2, 900, C.plum, 'center'); c.letterSpacing = '0px'; }
  else for (let a = 0; a < 5; a++) { c.beginPath(); c.ellipse(x + w * (0.2 + a * 0.15), y + h * (0.35 + (a % 2) * 0.3), r * 0.3, r * 0.42, 0.6 + a, 0, 7); c.fillStyle = C.plum; c.fill(); }
  c.restore();
}
export function drawSocial(c, p) {
  c.fillStyle = C.mist; c.fillRect(0, 0, 1600, 1000);
  c.fillStyle = C.navy; c.fillRect(0, 0, 220, 1000);
  disc(c, 56, 56, 22, C.coral); c.beginPath(); c.arc(56, 56, 22, -1.57, 1.57); c.fillStyle = C.butter; c.fill();
  txt(c, 'Halfmoon', 90, 57, 22, 900, C.white);
  ['Calendar', 'Drafts', 'Comments', 'Reels'].forEach((l, i) => { if (!i) rr(c, 16, 112, 188, 52, 26, C.lime); txt(c, l, 40, 139 + i * 62, 21, 800, i ? '#cccccc' : C.navy); });
  txt(c, 'Launch month', 262, 60, 38, 900);
  const gx = 262, gy = 140, cw = 182, ch = 200;
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d, i) => txt(c, d, gx + i * cw + 8, 116, 20, 700, '#5c5c5c'));
  const posts = [0, 2, 4, 8, 10, 12, 14, 15, 18, 21, 23, 25, 27];
  for (let i = 0; i < 28; i++) {
    const x = gx + (i % 7) * cw, y = gy + Math.floor(i / 7) * (ch + 10);
    rr(c, x, y, cw - 10, ch, 14, C.white); txt(c, String(i + 1), x + 14, y + 22, 18, 700, '#5c5c5c');
    const n = posts.indexOf(i);
    if (n >= 0) scaled(c, x + cw / 2 - 5, y + 118, pop(clamp((p - n * 0.032) / 0.08)), () => postArt(c, x + 12, y + 42, cw - 34, ch - 56, n));
  }
  // composer
  const o = seg(p, 0.5, 0.62);
  if (o > 0) {
    c.globalAlpha = o * 0.55; c.fillStyle = C.navy; c.fillRect(0, 0, 1600, 1000); c.globalAlpha = 1;
    c.save(); c.translate(0, (1 - o) * 1000);
    rr(c, 330, 130, 1060, 740, 30, C.white);
    postArt(c, 370, 170, 500, 660, 1);
    c.letterSpacing = '-2px'; txt(c, 'It ships', 400, 222, 58, 900, C.cream); txt(c, 'Monday', 400, 276, 58, 900, C.butter); c.letterSpacing = '0px';
    txt(c, 'New post', 910, 208, 34, 900);
    const cap = 'The Monday box is here. Roasted Friday, on your step before your first meeting.';
    const shown = cap.slice(0, Math.floor(cap.length * clamp((p - 0.62) / 0.18)));
    rr(c, 910, 246, 440, 220, 16, C.mist);
    let l = '', y = 284; c.font = `500 24px ${FONT}`;
    for (const word of shown.split(' ')) { if (c.measureText(l + word).width > 390) { txt(c, l, 934, y, 24, 500); l = ''; y += 38; } l += `${word} `; }
    txt(c, l, 934, y, 24, 500);
    txt(c, 'Where', 910, 510, 20, 800);
    ['Feed', 'Story', 'Reel'].forEach((s, i) => { const on = p > 0.7 + i * 0.04; rr(c, 910 + i * 132, 534, 120, 50, 25, on ? C.violet : C.mist); txt(c, s, 970 + i * 132, 560, 20, 800, on ? C.white : '#5c5c5c', 'center'); });
    txt(c, 'When', 910, 630, 20, 800); rr(c, 910, 654, 440, 56, 14, C.mist); txt(c, 'Monday, 8:00 in the morning', 934, 683, 22, 600);
    const ok = p > 0.93; rr(c, 910, 752, 440, 72, 36, ok ? C.lime : C.navy); txt(c, ok ? 'Scheduled' : 'Schedule post', 1130, 789, 26, 900, ok ? C.navy : C.white, 'center');
    c.restore();
    cursor(c, lerp(1500, 1240, seg(p, 0.8, 0.92)), lerp(500, 790, seg(p, 0.8, 0.92)), 'Social');
  }
}

// ---------- the phone on the tripod, 540 x 1100 ----------
function heart(c, x, y, s, f) {
  c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-22, -10, -10, -24, 0, -12); c.bezierCurveTo(10, -24, 22, -10, 0, 8); c.fillStyle = f; c.fill(); c.restore();
}
export function drawPhone(c, p) {
  const g = c.createLinearGradient(0, 0, 0, 1100); g.addColorStop(0, C.coral); g.addColorStop(1, '#c2325a'); c.fillStyle = g; c.fillRect(0, 0, 540, 1100);
  disc(c, 270, 520, 250 + Math.sin(p * 9) * 14, 'rgba(255,241,221,.16)');
  c.save(); c.translate(270, 520 + Math.sin(p * 12) * 12); c.rotate(Math.sin(p * 10) * 0.06); cup(c, 0, 0, 1.7, p * 4); c.restore();
  ['It ships', 'Monday'].forEach((s, i) => { const k = pop(clamp((p - i * 0.07) / 0.1)); scaled(c, 270, 170 + i * 92, k, () => { c.letterSpacing = '-4px'; txt(c, s, 270, 170 + i * 92, 104, 900, i ? C.butter : C.cream, 'center'); c.letterSpacing = '0px'; }); });
  rr(c, 200, 22, 140, 34, 17, '#000');
  for (let i = 0; i < 9; i++) { const t = (p * 2.2 + i * 0.13) % 1; if (p < 0.15) break; c.globalAlpha = 1 - t; heart(c, 478 + Math.sin(t * 8 + i) * 20, 800 - t * 430, 1.1 + (i % 3) * 0.4, i % 2 ? C.cream : C.lime); } c.globalAlpha = 1;
  heart(c, 478, 850, 2.2, p > 0.2 ? C.lime : C.white);
  [['Finally, weekday coffee', 0.3, 0], ['Do you ship to Austin?', 0.45, 0], ['We do! Box lands Monday', 0.66, 1]].forEach(([s, a, me], i) => {
    const k = seg(p, a, a + 0.1); if (!k) return; c.globalAlpha = k; const y = 830 + i * 76 + (1 - k) * 40;
    c.font = `700 23px ${FONT}`; const w = c.measureText(s).width + 44;
    rr(c, 24, y, w, 60, 30, me ? C.lime : 'rgba(11,11,11,.86)'); txt(c, s, 46, y + 31, 23, 700, me ? C.navy : C.white); c.globalAlpha = 1;
  });
}

export const SCREENS = {
  design: { w: 1600, h: 1000, draw: drawDesign },
  code: { w: 1600, h: 1000, draw: drawCode },
  social: { w: 1600, h: 1000, draw: drawSocial },
  phone: { w: 540, h: 1100, draw: drawPhone },
};

export function makeScreen(name, quality = 1) {
  const s = SCREENS[name], canvas = document.createElement('canvas');
  canvas.width = s.w * quality; canvas.height = s.h * quality;
  const c = canvas.getContext('2d'); let last = -1;
  return {
    canvas,
    draw(p) {
      if (Math.abs(p - last) < 0.0008) return false;
      last = p; c.setTransform(quality, 0, 0, quality, 0, 0); s.draw(c, p); return true;
    },
  };
}
export const fontsReady = () => Promise.all([500, 700, 800, 900].map((w) => document.fonts.load(`${w} 40px Figtree`))).catch(() => {});
