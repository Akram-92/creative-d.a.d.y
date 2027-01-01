// Long work in small pieces with a frame drawn in between, so the opening keeps moving meanwhile.
export const frame = () => new Promise((done) => {
  const late = setTimeout(done, 100); // a hidden tab draws no frames
  requestAnimationFrame(() => { clearTimeout(late); setTimeout(done, 0); });
});

/** The same for the 3D room, which also stands aside while the opening crumbles: both need the graphics card. */
export const breathe = async () => {
  await frame();
  if (window.introOpened && !window.introDone) await new Promise((done) => document.addEventListener('intro:done', done, { once: true }));
};

/** Run a generator to its end, pausing whenever ms have gone by. Once mayPause says no, the rest is done in one go. */
export async function gently(steps, ms = 24, mayPause = () => true, pause = breathe) {
  let from = performance.now(), step;
  while (!(step = steps.next()).done) if (performance.now() - from > ms && mayPause()) { await pause(); from = performance.now(); }
  return step.value;
}

/** The same work in one go. */
export function atOnce(steps) { let step; do step = steps.next(); while (!step.done); return step.value; }
