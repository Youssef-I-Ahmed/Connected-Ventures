'use client';
import {useEffect, useRef} from 'react';
import {SERVICE_PIECES} from './services-pieces';
import './services-strip.css';

// Home "Services" strip: the five Figma puzzle pieces arrive pulled apart and
// slide together as the strip scrolls into view, locking on the last piece.
type Service = [title: string, body: string];

// where each piece starts, in % of the strip (x, y) and degrees
const SCATTER: [number, number, number][] = [
  [-9, 26, -5], [-3, -30, 4], [0, 34, -3], [4, -24, 5], [10, 30, -4],
];

export function ServicesStrip({items}: {items: Service[]}) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 760px)').matches) return;
    let dead = false, kill = () => {};
    (async () => {
      const [{gsap}, {ScrollTrigger}] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      const pieces = gsap.utils.toArray<HTMLElement>('.sv-piece', el);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el.querySelector('.sv-board'), start: 'top 88%', end: 'center 52%', scrub: 0.7,
          onLeave: () => el.classList.add('is-locked'),
          onEnterBack: () => el.classList.remove('is-locked'),
        },
      });
      pieces.forEach((p, i) => {
        const [x, y, r] = SCATTER[i];
        tl.fromTo(p, {xPercent: x, yPercent: y, rotation: r, opacity: 0.35},
          {xPercent: 0, yPercent: 0, rotation: 0, opacity: 1, ease: 'power3.out', duration: 1}, i * 0.12);
      });
      tl.fromTo(el.querySelector('.sv-title'), {yPercent: 40, opacity: 0}, {yPercent: 0, opacity: 1, ease: 'power3.out', duration: 0.6}, 0);
      kill = () => { tl.scrollTrigger?.kill(); tl.kill(); };
    })();
    return () => { dead = true; kill(); };
  }, []);

  return (
    <section ref={root} className="sv" aria-labelledby="sv-title">
      <h2 id="sv-title" className="sv-title">Services</h2>
      <ol className="sv-board">
        {items.map(([title, body], i) => {
          const p = SERVICE_PIECES[i];
          return (
            <li key={title} className="sv-piece" style={{'--x': `${(p.x / 1030) * 100}%`} as React.CSSProperties}>
              <svg className="sv-shape" viewBox="0 0 1030 214" aria-hidden="true" focusable="false">
                <g transform={`translate(${p.x} ${p.y})`}>
                  <path d={p.fill} fill="#d7d3cf" />
                  <path d={p.edge} fill="#33201a" fillOpacity="0.1" />
                </g>
              </svg>
              <div className={'sv-text ' + (i % 2 ? 'is-top' : 'is-bottom')}>
                <span className="sv-num">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
