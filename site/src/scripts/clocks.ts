// Live time for the clocks (components/Clock.astro). The browser's own time zone data does the work,
// so daylight saving in New York is always right. It ticks once a second, and only while a clock is on screen.
const clocks = [...document.querySelectorAll<HTMLElement>('[data-clock]')].map((el) => {
  const zone = el.dataset.clock!;
  const $ = (s: string) => el.querySelector<SVGElement & HTMLElement>(s);
  return {
    el, h: $('[data-h]')!, m: $('[data-m]')!, s: $('[data-s]')!, time: $('[data-time]')!, day: $('[data-day]')!, ahead: $('[data-ahead]'),
    parts: new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }),
    clock: new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit' }),
    weekday: new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'long' }),
  };
});

if (clocks.length) {
  // count seconds from the start of this minute, so the second hand always moves forward past 12
  const start = Math.floor(Date.now() / 60000) * 60;
  const turn = (hand: SVGElement, deg: number) => { hand.style.transform = `rotate(${deg}deg)`; };
  const write = (el: Element, text: string) => { if (el.textContent !== text) el.textContent = text; };

  const show = () => {
    const now = new Date(), sec = Math.floor(now.getTime() / 1000);
    let first = 0; // the first clock's distance from UTC, to compare the others with
    clocks.forEach((c, i) => {
      const p: Record<string, number> = {};
      for (const { type, value } of c.parts.formatToParts(now)) p[type] = Number(value);
      turn(c.h, (p.hour % 12) * 30 + p.minute / 2);
      turn(c.m, p.minute * 6 + p.second / 10);
      turn(c.s, (sec - start) * 6);
      c.el.classList.toggle('night', p.hour < 6 || p.hour >= 18);
      write(c.time, c.clock.format(now)); write(c.day, c.weekday.format(now));
      const offset = (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) / 1000 - sec) / 3600;
      if (!i) first = offset; else if (c.ahead) write(c.ahead, `, ${Math.round(offset - first)} hours ahead`);
    });
  };

  let timer = 0, seen = false;
  const tick = () => { show(); timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5); };
  const update = () => { clearTimeout(timer); if (seen && !document.hidden) tick(); };
  show();
  new IntersectionObserver((entries) => { seen = entries[entries.length - 1].isIntersecting; update(); }).observe(clocks[0].el.parentElement!);
  document.addEventListener('visibilitychange', update);
}
