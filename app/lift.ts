/*
  One puzzle piece at a time comes out of its place and drops back in.
  - Mouse: the piece under the pointer comes out and stays out until the pointer leaves.
  - On its own: every EVERY seconds the next piece on the screen does it, on touch screens too.
  This only sets .is-up; the css of each section says what "out" looks like. Nothing runs while the
  section is off the screen or the tab is hidden, and reduced motion gets none of it.
*/
export const EVERY = 8; // seconds from one lift to the next
export const OUT = 1.9; // seconds a piece takes to come out and wait there

/** `ready`: may this piece move now? `restart` starts the EVERY seconds again. */
export function liftInTurn(section: HTMLElement, pieces: HTMLElement[], ready: (piece: HTMLElement) => boolean) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), off = new AbortController();
  let timer = 0, last = -1, seen = false, hovered: HTMLElement | null = null;

  const show = (piece: HTMLElement | null) => pieces.forEach(el => el.classList.toggle('is-up', el === piece));
  const onScreen = (el: HTMLElement) => {
    const r = el.getBoundingClientRect(), middle = r.top + r.height / 2;
    return middle > 0 && middle < innerHeight && r.left > -2 && r.right < innerWidth + 2;
  };
  const next = () => {
    for (let i = 1; i <= pieces.length; i++) {
      const at = (last + i) % pieces.length;
      if (ready(pieces[at]) && onScreen(pieces[at])) { last = at; return pieces[at]; }
    }
    return null;
  };
  const beat = () => {
    show(next());
    timer = window.setTimeout(() => { show(null); timer = window.setTimeout(beat, (EVERY - OUT) * 1000); }, OUT * 1000);
  };
  const restart = () => {
    clearTimeout(timer); show(hovered);
    if (seen && !hovered && !calm.matches && !document.hidden) timer = window.setTimeout(beat, EVERY * 1000);
  };

  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; restart(); });
  io.observe(section);
  pieces.forEach(el => {
    el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || calm.matches) return;
      hovered = el; restart();
    }, {signal: off.signal});
    el.addEventListener('pointerleave', () => { if (hovered === el) { hovered = null; restart(); } }, {signal: off.signal});
  });
  document.addEventListener('visibilitychange', restart, {signal: off.signal});
  calm.addEventListener('change', restart, {signal: off.signal});
  return {restart, stop() { clearTimeout(timer); io.disconnect(); off.abort(); show(null); }};
}
