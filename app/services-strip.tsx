'use client';
import {useEffect, useRef} from 'react';
import type {CSSProperties} from 'react';
import {useLang} from './lang';
import {liftInTurn} from './lift';
import {LANDSCAPE, useLandscape} from './landscape';
import {placeOf, scenes} from './one-scroll';
import {piecePath} from './puzzle';
import './services-strip.css';

// "Services", on Home and at the top of the Services page: the section pins and the five puzzle pieces fly in one after
// another, each locking into the one before it. The newest locked piece turns brown.
// A locked piece under the mouse lifts out and takes the brown; every few seconds one does it by itself (lift.ts).
// Numbers tuned by Yousef in _site-proposals/services-idea2-lab.html.
const TUNE = {
  ratio: 1.4,      // piece height / width
  tab: 0.21,       // tab size, share of the piece width
  perCard: 120,    // scroll from one piece locking to the next, in px: three presses of the down arrow (40px each)
  smooth: 0.33,    // 0 = follows the scroll exactly
  stagger: 0.9,    // how many pieces are moving at once
  hold: 0.16,      // share of the scroll spent fully locked at the end
  ease: 3,         // ease-out power
  dx: 31,          // fly-in distance, vw
  dy: 163,         // up / down offset, px
  rot: 16,         // start rotation, deg
  lock: 1,         // share of its flight after which a piece counts as locked and turns brown
};
// Phones run the same animation with bigger pieces (64vw, in the css; number and text scale with them): the row slides so the piece
// that is landing is always the one in view, and each one rests a moment so it can be read.
const PHONE = {...TUNE, length: 300 /* extra scroll while pinned, in vh */, stagger: 0.6, hold: 0.1, dx: 48, dy: 120, lock: 0.8};
const W = 200;
// Extra scroll while pinned: every piece's share, then the hold at the end.
const pinned = (n: number) => Math.round(TUNE.perCard * (n - 1 + TUNE.stagger) / (1 - TUNE.hold));
// before: the side towards the piece before it, which is the left one, or the right one in Arabic
const edges = (i: number, n: number, ar: boolean) => {
  const before = i ? (i % 2 ? 1 : -1) : 0, after = i < n - 1 ? (i % 2 ? 1 : -1) : 0;
  return ar ? {l: after, r: before} : {l: before, r: after};
};

// `as`: h2 on Home, h1 on the Services page where it is the page title.
export function ServicesStrip({as: Title = 'h2'}: {as?: 'h1' | 'h2'}) {
  const {t: {services: {title: heading, items}}, ar, dir} = useLang();
  const root = useRef<HTMLElement>(null);
  // phones held sideways: the phone animation with wide, low pieces
  const wide = useLandscape(), H = W * (wide ? .5 : TUNE.ratio), tab = W * (wide ? .075 : TUNE.tab);

  useEffect(() => {
    const sec = root.current;
    if (!sec) return;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)'), phone = matchMedia(`(max-width: 760px), ${LANDSCAPE}`);
    const stick = sec.querySelector<HTMLElement>('.sv-stick')!;
    const row = sec.querySelector<HTMLElement>('.sv-row')!;
    const pcs = Array.from(sec.querySelectorAll<HTMLElement>('.sv-piece'));
    const n = pcs.length;
    let cur = -1, raf = 0, visible = false, newest = -1;
    const lift = liftInTurn(sec, pcs, el => el.classList.contains('is-locked'));

    const progress = () => {
      const r = sec.getBoundingClientRect(), span = r.height - stick.offsetHeight;
      return Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
    };
    const render = (p: number) => {
      const T = phone.matches ? PHONE : TUNE;
      const q = Math.min(1, p / (1 - T.hold));
      const total = pcs.reduce((a, el) => a + el.offsetWidth, 0);
      const over = Math.max(0, total - row.clientWidth), w = pcs[0].offsetWidth;
      let shift = over * q;
      const k = q * (n - 1 + T.stagger) + 1e-6;
      let last = -1;
      pcs.forEach((el, i) => {
        const t = Math.min(1, Math.max(0, (k - i) / T.stagger));
        const e = 1 - Math.pow(1 - t, T.ease), u = 1 - e, s = i % 2 ? -1 : 1;
        el.style.transform = `translate(${u * T.dx * dir}vw,${u * T.dy * s}px) rotate(${-u * T.rot * s * dir}deg)`;
        el.classList.toggle('is-locked', t >= T.lock);
        if (t >= T.lock) last = i;
        if (phone.matches) { // centre piece i while it lands
          const at = Math.min(over, Math.max(0, w * i - (row.clientWidth - w) / 2));
          shift = i ? shift + (at - shift) * e : at;
        }
      });
      row.style.transform = `translateX(${-shift * dir}px)`;
      pcs.forEach((el, i) => el.classList.toggle('is-current', i === last));
      if (last !== newest) { newest = last; lift.restart(); }
    };
    const loop = () => {
      raf = 0;
      const target = progress();
      cur = cur < 0 ? target : cur + (target - cur) * (1 - TUNE.smooth);
      if (Math.abs(target - cur) < 1e-4) cur = target;
      render(cur);
      if (visible && cur !== target) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && visible && motion.matches) raf = requestAnimationFrame(loop); };
    const reset = () => {
      sec.classList.toggle('is-animated', motion.matches);
      if (!motion.matches) { pcs.forEach(el => { el.style.transform = ''; el.classList.remove('is-current', 'is-locked'); }); row.style.transform = ''; return; }
      cur = -1; kick();
    };
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); });
    io.observe(sec);
    const onScroll = () => motion.matches && kick();
    addEventListener('scroll', onScroll, {passive: true});
    addEventListener('resize', onScroll);
    motion.addEventListener('change', reset);
    phone.addEventListener('change', onScroll);
    reset();
    // one stop for each piece, just as it has locked
    const noScenes = scenes(sec, () => {
      if (!motion.matches) return [];
      const T = phone.matches ? PHONE : TUNE;
      return pcs.map((_, i) => ({y: placeOf(sec, (i + T.stagger) / (n - 1 + T.stagger) * (1 - T.hold), stick.offsetHeight), t: i ? .85 : 1.3}));
    });
    return () => { noScenes(); lift.stop(); io.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); motion.removeEventListener('change', reset); phone.removeEventListener('change', onScroll); };
  }, [dir]);

  return (
    <section ref={root} className="sv" aria-labelledby="sv-title" style={{'--sv-length': `${pinned(items.length)}px`, '--sv-length-phone': `${PHONE.length}vh`} as CSSProperties}>
      <div className="sv-stick">
        <Title id="sv-title" className="sv-title">{heading}</Title>
        <ol className="sv-row">
          {items.map(([title, body], i) => (
            <li key={title} className="sv-piece" style={{aspectRatio: `${W}/${H}`}}>
              <div className="sv-lift">
                <svg className="sv-shape" viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
                  <path d={piecePath(W, H, edges(i, items.length, ar), tab)} />
                </svg>
                <div className="sv-text">
                  <span className="sv-num">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
