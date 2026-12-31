import {STANDARD} from './standard';

/*
  One scroll, one scene (switch: oneScroll): a turn of the wheel, a trackpad push, a swipe or an arrow press carries the page
  to the next scene and stops exactly on it, however hard it is. The same rules as Connected Group's Subsidiaries.
  Each pinned section says where its scenes are with scenes(); the footer is the last stop. A page without scenes (Careers,
  Connect), the plain versions and reduced motion scroll as usual. The scrollbar is always free.
*/
export type Stop = {y: number; t: number}; // place in the page, seconds to get there from the stop before it
const sources = new Map<HTMLElement, () => Stop[]>();

export const topOf = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
/** The section's own progress (0..1) as a place in the page */
export const placeOf = (sec: HTMLElement, p: number, view = innerHeight) => topOf(sec) + p * Math.max(0, sec.offsetHeight - view);

/** Call once the section is really animated; returns the undo. */
export function scenes(sec: HTMLElement, stops: () => Stop[]) {
  sources.set(sec, stops);
  return () => { if (sources.get(sec) === stops) sources.delete(sec); };
}

const CLEAR = 24; // px of page kept under the screen at the last scene, so nothing of the footer shows before it is done
const SWIPE = 14; // px a finger travels before it counts
const ease = (t: number) => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;

export function startOneScroll() {
  if (!STANDARD.oneScroll || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const off = new AbortController(), signal = off.signal;
  let raf = 0, moving = 0, ends = 0, index = -1, sized = -1e4, wait = 0; // moving: the direction of the move under way

  const max = () => document.documentElement.scrollHeight - innerHeight;
  const list = () => {
    const end = max(), own = [...sources.values()].flatMap(f => f());
    if (!own.length) return [];
    const main = document.querySelector('main')!, done = Math.min(end, topOf(main) + main.offsetHeight - innerHeight - CLEAR); // the page's end
    const all = [{y: 0, t: 1}, ...own].map(s => ({...s, y: Math.round(Math.max(0, Math.min(done, s.y)))})).sort((a, b) => a.y - b.y);
    // down to the footer; a footer taller than the screen takes more than one
    for (let y = all[all.length - 1].y; y < end;) all.push({y: y = Math.round(end - y > innerHeight * 1.02 ? y + innerHeight * .85 : end), t: .9});
    return all.filter((s, i) => !i || s.y - all[i - 1].y > 48 || s.y === end);
  };
  const jump = (y: number) => scrollTo({top: y, behavior: 'instant'});
  const halt = () => { cancelAnimationFrame(raf); moving = 0; };
  function go(to: number, seconds: number) {
    halt();
    const from = scrollY, start = performance.now();
    moving = Math.sign(to - from); ends = start + seconds * 1000;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1000 / seconds));
      jump(from + (to - from) * ease(t));
      if (t < 1) raf = requestAnimationFrame(tick);
      else { moving = 0; index = list().findIndex(s => Math.abs(s.y - to) < 3); }
    };
    raf = requestAnimationFrame(tick);
  }
  /** false: there is nothing that way, or this page has no scenes, so the browser scrolls */
  function step(dir: number, dry = false) {
    const all = list(), y = scrollY, i = dir > 0 ? all.findIndex(s => s.y > y + 6) : all.findLastIndex(s => s.y < y - 6);
    if (i < 0) return false;
    if (!dry && moving !== dir) go(all[i].y, all[dir > 0 ? i : i + 1]?.t ?? 1); // the same passage takes as long both ways
    return true;
  }
  const html = document.documentElement;
  const busy = () => html.hasAttribute('data-turn');
  const shut = () => !!document.querySelector('.header[data-menu]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '');

  // Wheel and trackpad: a trackpad keeps sending after the fingers have left, so only a fresh push counts;
  // a wheel's notch is told by its own count (120 each), because its pixels shrink with the display scale
  let last = 0, way = 0, size = 0, pushed = -1e4, sum = 0, low = 0, spent = false;
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY || shut()) return;
    const dir = Math.sign(e.deltaY), now = e.timeStamp; // when the hand moved, not when a busy page got to it
    if (!step(dir, true) && !moving) return;
    e.preventDefault();
    if (busy()) return;
    const count = (e as WheelEvent & {wheelDeltaY?: number}).wheelDeltaY;
    const a = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), since = now - pushed;
    const notch = (!!count && count % 120 === 0 && a >= 20) || (a >= 80 && Math.abs(a - size) < 1), ready = now > ends && since > 440;
    if (dir !== way || (now - last > 170 && (!notch || ready))) { sum = size = low = 0; spent = false; }
    if (spent && (notch ? ready : ready && low && a > low * 1.7 + 8)) { spent = false; sum = low = 0; } // rising well clear of its lowest is a new push
    last = now; way = dir; size = notch || !size ? a : size * .7 + a * .3; sum += a;
    if (since > 200) low = low ? Math.min(low, size) : size;
    if (!spent && sum >= 10) { spent = true; pushed = now; low = 0; step(dir); }
  }, {passive: false, signal});

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || shut()) return;
    const space = e.key === ' ' && !(e.target as Element).closest?.('a,button');
    const dir = e.key === 'ArrowDown' || e.key === 'PageDown' || (space && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' || space ? -1 : 0;
    if (!dir) { if (e.key === 'Home' || e.key === 'End') halt(); return; }
    if (busy() || step(dir)) e.preventDefault();
  }, {signal});

  // Finger: a swipe starts the move and the scene plays at its own pace
  let finger: {x: number; y: number; way: number; done: boolean} | null = null;
  addEventListener('touchstart', e => {
    const t = e.touches[0];
    finger = e.touches.length > 1 || shut() || (visualViewport?.scale ?? 1) > 1.05 ? null : {x: t.clientX, y: t.clientY, way: 0, done: false};
  }, {passive: true, signal});
  addEventListener('touchmove', e => {
    if (!finger) return;
    if (e.touches.length > 1) { finger = null; return; }
    const dx = e.touches[0].clientX - finger.x, dy = finger.y - e.touches[0].clientY;
    if (!finger.way) {
      if (!dx && !dy) return;
      if (Math.abs(dx) > Math.abs(dy) || (!step(Math.sign(dy), true) && !moving)) { finger = null; return; } // sideways, or pulling the page to refresh it
      finger.way = 1;
    }
    if (e.cancelable) e.preventDefault();
    if (finger.done || Math.abs(dy) < SWIPE || busy()) return;
    finger.done = true; step(Math.sign(dy));
  }, {passive: false, signal});

  // still on its scene after the window changes size or the phone turns
  addEventListener('scroll', () => { if (!moving && performance.now() - sized > 900 && index >= 0 && Math.abs((list()[index]?.y ?? -99) - scrollY) > 4) index = -1; }, {passive: true, signal});
  addEventListener('resize', () => {
    sized = performance.now(); clearTimeout(wait);
    wait = window.setTimeout(() => { const s = list()[index]; if (s && !moving && !shut()) jump(s.y); }, 350);
  }, {signal});
  return () => { halt(); clearTimeout(wait); off.abort(); };
}
