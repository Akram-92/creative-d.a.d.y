// Neon highlights: the green words of a title wait as a thin outline, then flicker on like a tube when they come into view.
// The rest of the title stays plain. The look and the flicker live in global.css under "Neon highlights".
// Without JavaScript the words are simply green; with reduced motion they are simply lit.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const marks = [...document.querySelectorAll<HTMLElement>('[data-hero] h1 > span, .section h2 .hl-lime')];

// Wrap each word, keeping the spaces (and non-breaking spaces) as they are
marks.forEach((mark) => {
  let n = 0;
  mark.replaceChildren(...mark.textContent!.split(/([ \n\t]+)/).filter(Boolean).map((part) => {
    if (/^[ \n\t]+$/.test(part)) return document.createTextNode(' ');
    const word = document.createElement('span');
    word.className = 'tube';
    word.style.setProperty('--i', String(n++));
    word.dataset.text = part; // the glow behind the letters is a copy of the word
    word.textContent = part;
    return word;
  }));
  mark.classList.add('neon');
});

if (!calm) {
  const light = (mark: Element) => mark.classList.add('is-lit');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { light(e.target); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -18% 0px' });

  marks.forEach((mark) => {
    mark.classList.add('is-waiting');
    if (mark.closest('[data-hero]') && document.documentElement.classList.contains('intro-on') && !(window as any).introOpened) {
      // the hero lights up as the opening parts; the timer covers an opening that never finishes
      document.addEventListener('intro:open', () => setTimeout(() => light(mark), 1900), { once: true }); // once the headline is in
      setTimeout(() => light(mark), 11000);
    } else io.observe(mark);
  });
}
