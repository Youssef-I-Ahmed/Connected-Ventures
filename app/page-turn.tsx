'use client';
import {useEffect, useLayoutEffect, useRef} from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {barePath} from './lang';
import {edge} from './site-footer';
import './page-turn.css';

/*
  The preloader and the page transition: every page is one puzzle piece, and it turns.
  - First visit of a session: a thick piece spins; when the page is ready its last turn shows the site.
  - A link inside the site: the page shrinks to a piece, turns over, and opens as the next page.
  While <html> has data-turn the 3D pages draw one picture and wait (turning() in stage3d.ts).
  Reduced motion, and browsers without view transitions, simply change the page.
*/
const OPEN = .8, TURN = 1.05; // seconds: the preloader's last half turn; a whole page turn
const LONGEST = 4000;         // ms the preloader may wait for a slow connection
const SIGNS = [1, 1, -1, 1];  // knobs and socket [top, right, bottom, left]: the same from both sides
const LAYERS = 12;            // thickness of the spinning piece

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const outline = (u: number, x = 0, y = 0) => {
  const [t, r, b, l] = SIGNS, k = u * .3, X = x + u, Y = y + u;
  return `M${x} ${y}${edge(x, y, X, y, 0, -1, t, k)}${edge(X, y, X, Y, 1, 0, r, k)}${edge(X, Y, x, Y, 0, 1, b, k)}${edge(x, Y, x, y, -1, 0, l, k)}Z`;
};

/* ---------- The turn ---------- */
type Doc = Document & {startViewTransition?: (change: () => void | Promise<void>) => {ready: Promise<void>; finished: Promise<void>}};
const canTurn = () => !!(document as Doc).startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A page at t: 0 is a small piece seen from its edge, 1 is the whole screen */
function opening(t: number, from: 1 | -1) {
  const W = innerWidth, H = innerHeight, small = Math.min(W * .46, H * .42), whole = Math.hypot(W, H) * 3.5;
  const angle = 90 * (1 - clamp(t / .55)) ** 3, u = Math.exp(mix(Math.log(small), Math.log(whole), clamp((t - .12) / .88) ** 2.4));
  return {transform: `perspective(${W < 700 ? 900 : 1500}px) rotateY(${angle * from}deg)`, clipPath: `path("${outline(u, W / 2 - u / 2, H / 2 - u / 2)}")`};
}
const film = (who: 'old' | 'new', seconds: number, at: (t: number) => Keyframe) => document.documentElement.animate(
  Array.from({length: 41}, (_, i) => at(i / 40)), {duration: seconds * 1000, fill: 'both', pseudoElement: `::view-transition-${who}(root)`}).finished;

async function turn(change: () => void | Promise<void>, play: () => Promise<unknown>[]) {
  const view = (document as Doc).startViewTransition!(change);
  try { await view.ready; await Promise.all(play()); } catch { /* the browser skipped it, for example in a hidden tab */ }
  await view.finished.catch(() => undefined);
}
const openSite = (change: () => void) => turn(change, () => [film('new', OPEN, t => opening(t, -1)), film('old', OPEN, t => ({opacity: t < .08 ? 1 : 0}))]);
const turnPage = (change: () => Promise<void>) => turn(change, () => [
  film('old', TURN, t => t < .5 ? {...opening(1 - t * 2, 1), opacity: 1} : {...opening(0, 1), opacity: 0}),
  film('new', TURN, t => t < .5 ? {...opening(0, -1), opacity: 0} : {...opening(t * 2 - 1, -1), opacity: 1}),
]);

/* ---------- Pages ready before they are needed ---------- */
const CODE: Record<string, () => Promise<unknown>> = {
  '/about': () => import('./about-story'),
  '/subsidiaries': () => import('./subsidiaries-tower'),
  '/why-us': () => import('./why-us-pieces'),
  '/careers': () => import('./careers-piece'),
};
const warm = (path: string) => CODE[barePath(path)]?.().catch(() => undefined) ?? Promise.resolve();
const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms));
async function until(ok: () => unknown, most: number) { for (const end = performance.now() + most; !ok() && performance.now() < end;) await wait(16); }
const linkOf = (e: Event) => {
  const a = (e.target as Element | null)?.closest?.('a');
  return a && a.origin === location.origin && !a.target && !a.hasAttribute('download') ? a : null;
};

export function PageTurn() {
  const path = usePathname(), router = useRouter(), loader = useRef<HTMLDivElement>(null), here = useRef(path);
  useLayoutEffect(() => { here.current = path; }, [path]);

  // the preloader
  useEffect(() => {
    const html = document.documentElement;
    if (html.getAttribute('data-turn') !== 'open') return;
    let gone = false;
    const piece = loader.current!.firstElementChild!;
    const page = barePath(location.pathname) === '/' ? '.assembly-ready' : 'main > *';
    const loaded = Promise.race([wait(LONGEST), Promise.all([warm(location.pathname), document.fonts.ready, until(() => document.querySelector(page), LONGEST)])]);
    (async () => {
      let ready = false;
      loaded.then(() => { ready = true; });
      await Promise.all(piece.getAnimations().map(a => a.finished.catch(() => undefined)));
      while (!ready && !gone) await piece.animate([{transform: 'rotateY(630deg) scale(1.5)'}, {transform: 'rotateY(990deg) scale(1.5)'}], {duration: 1000}).finished;
      if (gone) return;
      const show = () => { html.setAttribute('data-turn', ''); };
      if (canTurn()) await openSite(show); else show();
      html.removeAttribute('data-turn');
      try { sessionStorage.setItem('cv-seen', '1'); } catch { /* private mode */ }
    })();
    return () => { gone = true; };
  }, []);

  // the transition
  useEffect(() => {
    let busy = false;
    const html = document.documentElement;
    const click = async (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !canTurn()) return;
      const a = linkOf(e);
      if (!a || a.pathname === location.pathname || a.hash) return;
      if ((barePath(a.pathname) === a.pathname) !== (barePath(location.pathname) === location.pathname)) return; // the other language is another document
      e.preventDefault(); // Next's link sees this and leaves the navigation to us
      if (busy || html.hasAttribute('data-turn')) return;
      busy = true;
      const to = a.pathname, href = to + a.search;
      html.toggleAttribute('data-turn-dark', [to, location.pathname].map(barePath).includes('/about'));
      try {
        await Promise.race([warm(to), wait(1500)]); // the old page stays alive while the next one loads
        html.setAttribute('data-turn', '');
        await turnPage(async () => {
          router.push(href);
          await until(() => here.current === to && document.querySelector('main > *'), 3000);
          scrollTo({top: 0, behavior: 'instant'});
        });
      } finally { busy = false; html.removeAttribute('data-turn'); html.removeAttribute('data-turn-dark'); }
    };
    const near = (e: Event) => { const a = linkOf(e); if (a) void warm(a.pathname); };
    document.addEventListener('click', click, true);
    document.addEventListener('pointerover', near, {passive: true});
    // when the first page has settled, fetch the code of the others
    const saver = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
    const timer = saver ? 0 : window.setTimeout(async () => { for (const p of Object.keys(CODE)) await warm(p); }, 4000);
    return () => { clearTimeout(timer); document.removeEventListener('click', click, true); document.removeEventListener('pointerover', near); };
  }, [router]);

  return (
    <div ref={loader} className="pl" aria-hidden="true">
      <div className="pl-piece">
        {Array.from({length: LAYERS}, (_, i) => (
          <svg key={i} viewBox="0 0 100 100" style={{transform: `translateZ(calc(var(--u) * ${((i / (LAYERS - 1) - .5) * .16).toFixed(4)}))`}}>
            {i ? <use href="#pl-shape" /> : <path id="pl-shape" d={outline(100)} />}
          </svg>
        ))}
      </div>
    </div>
  );
}
