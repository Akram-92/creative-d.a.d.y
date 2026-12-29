// Motion for the call-to-action buttons (components/Cta.astro) and the "Hi!" tag that follows the pointer over them.
// Every move starts from wherever the piece is right now, so leaving halfway through never makes it jump.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// a circle of radius r around the dot's place, or the whole pill; --c is the distance from that place to the right edge
const circle = (r: string) => `inset(calc(50% - ${r}) calc(var(--c) - ${r}) calc(50% - ${r}) calc(100% - var(--c) - ${r}) round 99px)`;
const NONE = circle('0px'), DOT = circle('5px'), DISC = circle('(var(--c) - 5px)'), FULL = 'inset(0px 0px 0px 0px round 99px)';
const OUT = 'cubic-bezier(.3, .7, .2, 1)', IN = 'cubic-bezier(.5, 0, .9, .5)', SPRING = 'cubic-bezier(.3, 1.6, .5, 1)';
const REST = 'translateY(0px) rotate(0deg)', BELOW = 'translateY(34px) rotate(-9deg)', ABOVE = 'translateY(-34px) rotate(10deg)';

document.querySelectorAll<HTMLElement>('[data-cta]').forEach((btn) => {
  const $ = (s: string) => btn.querySelector<HTMLElement>(s)!;
  const flood = $('.cta-flood'), disc = $('.cta-disc'), arrow = $('.cta-disc svg'), a = $('.cta-a'), b = $('.cta-b'), body = $('.cta-in');
  const running = new Map<Element, Animation>();

  // go(piece, property, [[value, ms, easing], ...], delay)
  const go = (el: HTMLElement, frames: [Keyframe, number, string?][], delay = 0) => {
    const total = Math.max(1, frames.reduce((sum, f) => sum + f[1], 0));
    const now = getComputedStyle(el), from: Keyframe = {};
    for (const k of Object.keys(frames[0][0])) from[k] = (now as any)[k];
    running.get(el)?.cancel();
    let t = 0;
    const keys: Keyframe[] = [{ ...from, offset: 0, easing: frames[0][2] ?? OUT }];
    frames.forEach(([k, ms], i) => { t += ms; keys.push({ ...k, offset: Math.min(1, t / total), easing: frames[i + 1]?.[2] ?? OUT }); });
    running.set(el, el.animate(keys, { duration: calm ? 0 : total, delay: calm ? 0 : delay, fill: 'both' }));
  };

  let on = false;
  const enter = () => {
    if (on) return; on = true;
    btn.dataset.on = ''; // the dot takes the flood's colour as it grows
    const fresh = !disc.dataset.big; // is the disc still on its way out from the last visit?
    go(flood, [[{ clipPath: FULL }, 280, 'cubic-bezier(.5, 0, .2, 1)']]);
    if (fresh) go(disc, [[{ clipPath: NONE }, 1], [{ clipPath: DISC }, 380, SPRING]], 260);
    else go(disc, [[{ clipPath: DISC }, 320]]);
    go(arrow, [[{ opacity: 0, transform: 'translateX(-9px)' }, 1], [{ opacity: 1, transform: 'translateX(0px)' }, 300]], fresh ? 360 : 120);
    go(a, [[{ transform: BELOW, opacity: 0 }, 210, IN]]);
    go(b, [[{ transform: ABOVE, opacity: 0 }, 1], [{ transform: REST, opacity: 1 }, 430, SPRING]], 160);
    go(body, [[{ transform: 'scale(1.025, .96)' }, 130], [{ transform: 'scale(1, 1)' }, 380, SPRING]]);
    disc.dataset.big = '1';
  };
  const leave = () => {
    if (!on) return; on = false;
    go(arrow, [[{ opacity: 0, transform: 'translateX(6px)' }, 140]]);
    go(b, [[{ transform: ABOVE, opacity: 0 }, 210, IN]]);
    go(a, [[{ transform: BELOW, opacity: 0 }, 1], [{ transform: REST, opacity: 1 }, 430, SPRING]], 160);
    go(body, [[{ transform: 'scale(1.02, .965)' }, 130], [{ transform: 'scale(1, 1)' }, 380, SPRING]]);
    go(disc, [[{ clipPath: FULL }, 300, 'cubic-bezier(.5, 0, .2, 1)']]);
    // the pill is all dark again: swap back to the resting layers, then let the dot pop in
    running.get(disc)!.onfinish = () => {
      delete disc.dataset.big; delete btn.dataset.on;
      running.get(disc)?.cancel(); running.delete(disc);
      go(flood, [[{ clipPath: NONE }, 0], [{ clipPath: DOT }, 320, SPRING]], 120);
      // start from nothing, not from the flooded pill
      const k = running.get(flood)!.effect as KeyframeEffect; const f = k.getKeyframes(); f[0].clipPath = NONE; k.setKeyframes(f);
    };
  };

  btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') enter(); });
  btn.addEventListener('pointerleave', () => { if (!btn.matches(':focus-visible')) leave(); });
  btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) enter(); });
  btn.addEventListener('blur', () => { if (!btn.matches(':hover')) leave(); });
});

// The tag: trails the pointer a little while it is over a button
const tag = document.querySelector<HTMLElement>('[data-hi]');
if (tag && !calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, over: Element | null = null;
  const loop = () => {
    x += (tx - x) * 0.2; y += (ty - y) * 0.2;
    tag.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    raf = over || Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = (e.target as Element).closest?.('[data-cta]') ?? null;
    if (!now && !over) return;
    // it hangs below right of the pointer, or below left when there is no room
    tx = e.clientX + (e.clientX > innerWidth - 110 ? -84 : 14); ty = e.clientY + 20;
    if (now && !over) { if (!raf) { x = tx; y = ty; } tag.classList.add('is-on'); }
    if (!now) tag.classList.remove('is-on');
    over = now;
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  const hide = () => { over = null; tag.classList.remove('is-on'); };
  document.documentElement.addEventListener('pointerleave', hide);
  addEventListener('scroll', hide, { passive: true });
}
