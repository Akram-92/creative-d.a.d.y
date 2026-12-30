// Scroll drives one GSAP timeline, which moves the camera, the chairs and the screens.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createStudio, ROOM } from './office.js';
import { loadSurfaces } from './surfaces.js';
import { fontsReady } from './screens.js';

gsap.registerPlugin(ScrollTrigger);

// The headline and the room are sized together, as large as fit side by side. Needs no 3D, so the opening can run it
// ahead of time and the headline is already at its final size when the page is shown.
export function fitHero(stage, hero, W, H, hd) {
  const tall = W / H < 0.9;
  // the cutaway from above, as large as its space allows: the full height on wide screens, the space over the text on phones
  const yaw = 0.7, tip = 0.52, t16 = Math.tan((16 * Math.PI) / 360), mid = [0.1, 1.5, 4.6], top = hd + (tall ? 0 : 4), low = tall ? hero.offsetTop - 12 : H - 10;
  const out = [Math.cos(tip) * Math.sin(yaw), Math.sin(tip), Math.cos(tip) * Math.cos(yaw)], right = [Math.cos(yaw), 0, -Math.sin(yaw)], up = [-Math.sin(tip) * Math.sin(yaw), Math.cos(tip), -Math.sin(tip) * Math.cos(yaw)], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const { l, r, b, f: front, h } = ROOM, e = 0.36, corners = [[l - e, h, b - e], [l - e, h, front + e], [r + e, h, b - e], [l - e, -0.4, front + e], [r + e, -0.4, b - e], [r + e, -0.4, front + e]].map((p) => p.map((v, k) => v - mid[k]));
  let far = 80, box, cx, cy; // the room's outline in pixels, refined until it fits
  const outline = () => { const pts = corners.map((p) => { const k = H / 2 / (t16 * (far - dot(p, out))); return [dot(p, right) * k, dot(p, up) * k]; }), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; return pts; };
  // every line of the headline, the paragraph and the buttons, as boxes the room must stay clear of
  gsap.set(hero, { clearProps: 'transform' });
  const origin = stage.getBoundingClientRect().top, measure = () => [...hero.querySelectorAll('h1, p, .btn')].flatMap((el) => { const q = document.createRange(); q.selectNodeContents(el); return el.matches('.btn') ? [el.getBoundingClientRect()] : [...q.getClientRects()]; });
  const fit = (width) => { for (let n = 0; n < 6; n++) { outline(); far *= Math.max((box[1] - box[0]) / width, (box[3] - box[2]) / (low - top)); } };
  fit(tall ? W * 1.02 : W * 2); cy = (top + low) / 2; cx = W / 2;
  const full = far, clears = (boxes, crop) => { // is the room, pinned a little past the right edge, clear of the words?
    const pts = outline(), wideBy = box[1] - box[0]; cx = W + wideBy * crop - wideBy / 2;
    const [a, b1, c1, d] = [pts[0], pts[1], pts[3], pts[5]].map((q) => [cx + q[0] - (box[0] + box[1]) / 2, cy - q[1] + (box[2] + box[3]) / 2]);
    const side = (y) => { for (const [q, z] of [[a, b1], [b1, c1], [c1, d]]) if (y >= q[1] && y <= z[1]) return q[0] + ((z[0] - q[0]) * (y - q[1])) / (z[1] - q[1]); return Infinity; }; // the room's left outline at height y
    return !boxes.some((q) => [q.top, (q.top + q.bottom) / 2, q.bottom].some((y) => side(y - origin) < q.right + 16));
  };
  // the largest headline and the largest room that fit together: try each size with several line lengths, keep the best pair
  let boxes = measure(), textRight = Math.max(...boxes.map((q) => q.right));
  if (!tall) {
    let best = null; const set = (size, em) => { stage.style.setProperty('--title', `${size}px`); stage.style.setProperty('--title-w', `${em}em`); };
    for (let size = Math.min(W * 0.068, 124); size >= 34; size -= 2) for (const em of [7.5, 8.7, 9.8, 11.2, 13.5]) {
      set(size, em); const rows = measure(), tallest = Math.max(...rows.map((q) => q.bottom)) - Math.min(...rows.map((q) => q.top)); if (tallest > H - hd - 52) continue;
      let crop = 0.02, n = 0; far = full; while (!clears(rows, crop) && n++ < 60) { if (crop < 0.11) crop += 0.015; else far *= 1.015; }
      const score = Math.log(size) + 1.15 * Math.log(full / far); if (n < 60 && (!best || score > best.score + 0.004)) best = { score, size, em, far, crop };
    }
    if (best) { set(best.size, best.em); far = best.far; boxes = measure(); textRight = Math.max(...boxes.map((q) => q.right)); clears(boxes, best.crop); }
  }
  outline();
  return { far, box, cx, cy, mid, out, textRight };
}

// The textures and people can download while the opening plays; building the room comes later.
let surfacesOnTheWay;
export const warm = () => (surfacesOnTheWay ??= loadSurfaces());

/** Before the page is shown: give the headline its final size. */
export async function prepareWalk(root) {
  await document.fonts.load('400 40px Anton').catch(() => {});
  const stage = root.querySelector('[data-stage]');
  fitHero(stage, root.querySelector('[data-hero]'), stage.clientWidth, stage.clientHeight, document.querySelector('[data-header]')?.offsetHeight ?? 0);
}

export async function startWalk(root, intro = false) {
  const [surfaces] = await Promise.all([warm(), fontsReady(), document.fonts.load('400 40px Anton').catch(() => {})]);
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const stage = $('[data-stage]'), canvas = $('canvas.gl'), hero = $('[data-hero]'), end = $('[data-end]');
  const cards = $$('[data-card]'), tabs = $$('[data-go]'), bar = $('[data-bar]'), backdrop = $('[data-backdrop]');
  const studio = createStudio(canvas, { small: Math.min(innerWidth, innerHeight) < 700, ...surfaces });
  const s = studio.state;
  const header = document.querySelector('[data-header]');
  let tl, W = 0, H = 0, hd = 0;

  // tick off the steps on a card as the screen reaches them
  const tick = (card, p) => { const li = [...card.querySelectorAll('li')]; li.forEach((e, i) => e.classList.toggle('on', p > 0.01 && i <= Math.floor(p * li.length))); };

  function build() {
    W = stage.clientWidth; H = stage.clientHeight; hd = header ? header.offsetHeight : 0; studio.resize(W, H);
    const a = W / H, tall = a < 0.9;
    tl?.scrollTrigger?.kill(); tl?.kill();

    // space left beside (or above) the text card; the site header is away during the walk, so the close-ups get the full height
    const cw = cards[0].offsetWidth + cards[0].offsetLeft, ch = H - Math.min(...cards.map((c) => c.offsetTop)), nav = 80;
    const fw = tall ? 0.94 : ((W - cw) / W) * 0.92, fh = tall ? ((H - ch - nav) / H) * 0.92 : 0.8;
    const sx = tall ? 0 : cw / W / 2, sy = tall ? (ch - nav) / H / 2 : 0;

    const { far, box, cx, cy, mid, out, textRight } = fitHero(stage, hero, W, H, hd);
    const left = tall ? 0 : textRight + 8;
    const wide = { px: mid[0] + far * out[0], py: mid[1] + far * out[1], pz: mid[2] + far * out[2], tx: mid[0], ty: mid[1], tz: mid[2], fov: 16, sx: (cx - W / 2 - (box[0] + box[1]) / 2) / W, sy: (H / 2 - cy - (box[2] + box[3]) / 2) / H };
    // the three lines: down behind the room, then a smooth quarter turn and off to the right
    {
      const band = tall ? W * 0.13 : Math.min(W * 0.068, 124), x0 = tall ? W * 0.35 : Math.max(left + 10, cx - (box[1] - box[0]) * 0.4), base = tall ? hero.offsetTop - 18 : H, inner = band * (tall ? 0.5 : 0.9);
      $$('[data-band]').forEach((p, i) => { const x = x0 + band * (i + 0.5), rad = inner + band * (2.5 - i), y = base - band * (i + 0.5); p.setAttribute('d', `M${x} ${-H * 0.1}V${y - rad}A${rad} ${rad} 0 0 0 ${x + rad} ${y}H${W * 1.1}`); p.setAttribute('pathLength', 1); p.style.strokeWidth = band + 1; });
      hero.style.setProperty('--cue', `${band / 2}px`);
    }
    const over = (i) => { // standing behind the chair
      const desk = studio.stations[i].g, f = tall ? 1.5 : Math.max(1, 1.45 / a), c = Math.cos(desk.rotation.y), n = Math.sin(desk.rotation.y), at = (x, z) => [desk.position.x + x * c + z * n, desk.position.z - x * n + z * c]; // from the desk's own point of view
      const [px, pz] = at((i === 2 ? -1.5 : 1.9) * f, 4.6 * f), [tx, tz] = at(i === 2 ? 0.55 : 0, -0.2);
      return { px, py: 1.75 + 0.55 * f, pz, tx, ty: 1.2, tz, fov: 34, sx, sy };
    };
    const close = (screen) => ({ ...studio.frame(screen, fw, fh), sx, sy });

    Object.assign(s, wide, { design: 0, code: 0, social: 0, phone: 0, r0: 0, r1: 0, r2: 0 });
    // the centring is set here, not in the CSS: GSAP can lose a CSS `translate`, and the card then hangs off the bottom
    gsap.set(cards, { yPercent: tall ? 0 : -50 });
    gsap.set([...cards, end], { opacity: 0, y: 30 }); gsap.set(hero, { opacity: 1, y: 0 });

    tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: root, start: () => `top top+=${stage.getBoundingClientRect().top > 0 ? parseFloat(getComputedStyle(stage).top) : 0}`,
        end: () => `+=${root.offsetHeight - H}`, scrub: 0.7,
        onUpdate: (st) => { bar.style.transform = `scaleX(${st.progress})`; },
      },
    });
    tl.to(hero, { opacity: 0, y: -40, duration: 0.6, ease: 'power1.in' }, 0.25);
    // the backdrop drifts as the camera leaves, and is put away once the room closes around it
    tl.fromTo(backdrop, { yPercent: 0, autoAlpha: 1 }, { yPercent: -7, duration: 1.6, ease: 'power1.in' }, 0.35).set(backdrop, { autoAlpha: 0 }, 2.35);
    let t = 0.35;
    ['design', 'code', 'social'].forEach((k, i) => {
      const st = studio.stations[i], card = cards[i], share = k === 'social' ? 2 / 3 : 1;
      tl.to(s, { ...over(i), duration: i ? 1.5 : 2.1 }, t); if (!i) t += 0.6;                                        // walk over
      tl.to(card, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, t + 1.15);
      if (i) tl.to(s, { [`r${i - 1}`]: 0, duration: 0.8 }, t + 0.1);
      t += 1.75;
      tl.to(s, { [`r${i}`]: 1, duration: 0.8 }, t).to(s, { ...close(st.screen), duration: 1.1 }, t + 0.1); // chair rolls aside, lean in
      t += 1.2; tl.addLabel(k, t + 0.35);
      tl.to(s, { [k]: 1, duration: 2.8, ease: 'none', onUpdate: () => tick(card, s[k] * share * 0.999) }, t); t += 2.9;
      if (k === 'social') {
        tl.to(s, { ...close(st.phone), duration: 1 }, t); t += 0.9;
        tl.to(s, { phone: 1, duration: 2, ease: 'none', onUpdate: () => tick(card, s.phone > 0.02 ? 0.99 : 0.66) }, t); t += 2.1;
      }
      tl.to(card, { opacity: 0, y: -24, duration: 0.35, ease: 'power1.in' }, t - 0.05);
    });
    tl.to(s, { ...wide, duration: 1.7 }, t).to(s, { r2: 0, duration: 0.9 }, t + 0.1);
    tl.set(backdrop, { autoAlpha: 1 }, t + 0.02).to(backdrop, { yPercent: 0, duration: 1.5, ease: 'power2.out' }, t + 0.2);
    tl.to(end, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, t + 1.35);
    tl.addLabel('end', t + 1.9).to({}, { duration: 0.5 }, t + 1.9);
    ScrollTrigger.refresh();
  }

  const go = (name, behavior = 'smooth') => {
    const st = tl.scrollTrigger, time = name === 'top' ? 0 : tl.labels[name];
    scrollTo({ top: st.start + (st.end - st.start) * (time / tl.duration()), behavior });
  };

  build();
  tabs.forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  // keyboard users who reach a link that is faded out are taken to it
  hero.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && tl.time() > 0.3) go('top', 'instant'); });
  end.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && tl.time() < tl.labels.end - 0.3) go('end', 'instant'); });

  let wait;
  addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (stage.clientWidth !== W || stage.clientHeight !== H) build(); }, 160); });
  if (matchMedia('(hover: hover)').matches) {
    const mx = gsap.quickTo(studio.ptr, 'x', { duration: 0.9, ease: 'power3' }), my = gsap.quickTo(studio.ptr, 'y', { duration: 0.9, ease: 'power3' });
    stage.addEventListener('pointermove', (e) => { mx(e.clientX / W - 0.5); my(e.clientY / H - 0.5); });
  }

  // draw only while the stage is on screen
  let visible = true, current = null;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
  let slow = 0, seen = 0, last = 0, settle = 0;
  const frame = (time) => {
    if (!visible) { last = 0; return; }
    const drew = studio.render(time);
    // if frames keep taking longer than 26 ms, trade a little sharpness in motion for smoothness; the first second and a half, busy with setting up, does not count
    settle ||= time + 1.5;
    const ms = (time - last) * 1000;
    if (drew && last && ms < 250 && time > settle) { seen++; slow += ms > 26; }
    last = time;
    if (seen === 40) { if (slow > 24) studio.ease(); seen = slow = 0; }
    const now = tl.time(), l = tl.labels;
    hero.classList.toggle('off', now > 0.8); end.classList.toggle('off', now < l.end - 0.7);
    const at = now < 2 ? '' : now < l.design + 2.9 ? 'design' : now < l.code + 2.9 ? 'code' : now < l.end - 1.2 ? 'social' : '';
    if (at === current) return;
    current = at;
    tabs.forEach((b) => (b.dataset.go === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  };
  // the three lines draw themselves down and round the bend
  const bands = $$('[data-band]');
  gsap.set(bands, { strokeDashoffset: 1 });
  const unveil = (delay) => gsap.timeline({ delay }).to(bands, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', stagger: 0.12 }, 0.15);
  if (intro && !window.introOpened && document.documentElement.classList.contains('intro-on')) document.addEventListener('intro:open', () => unveil(0.45), { once: true }); else unveil(0.1);
  if (intro && !window.introOpened && document.documentElement.classList.contains('intro-on')) { // the camera settles into place as the opening parts
    s.back = 0.12;
    document.addEventListener('intro:open', () => gsap.to(s, { back: 0, duration: 1.8, ease: 'power3.out' }), { once: true });
  }
  await studio.prepare();
  frame(gsap.ticker.time); gsap.ticker.add(frame); stage.classList.add('ready');
}
