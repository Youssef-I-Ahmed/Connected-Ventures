'use client';
import Link from 'next/link';
import {useEffect, useRef} from 'react';
import type {CSSProperties, ReactNode} from 'react';
import {Alexandria, Inter} from 'next/font/google';
import {COMPANY_SITES} from './company-sites';
import {useLang} from './lang';
import {EVERY_TOUCH, STANDARD, iphoneLight, noHover} from './standard';
import './site-footer.css';

// Footer built to SITE-STANDARDS.md sections 5 to 9. The page lifts off it like a
// piece coming unlocked, and the big wordmark breaks into the logo's two-tone
// puzzle wherever the cursor passes.
const display = Alexandria({subsets: ['latin'], weight: '800', variable: '--font-display', display: 'swap', preload: false});
const text = Inter({subsets: ['latin'], variable: '--font-footer', display: 'swap', preload: false});

// Every sister company except this one; Connected Group has its own link under the tagline.
const COMPANIES = [
  ['Flow', '#505a60'], ['Capital', '#173f35'],
  ['Conversions', '#491017'], ['Knowledge', '#034545'], ['Systems', '#151e89'],
  ['Identity', '#c08f22'], ['Potential', '#4c3c70'],
] as const;

// Without a link the icon is shown but isn't clickable; fill in href to turn it on.
const SOCIAL: {name: string; href: string; icon: ReactNode}[] = [
  {name: 'Instagram', href: '', icon: <g fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></g>},
  {name: 'LinkedIn', href: '', icon: <path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.6c.6-1 1.9-1.9 3.7-1.9 3.6 0 4.5 2.2 4.5 5.4V21h-4v-5.5c0-1.5-.3-2.7-1.9-2.7s-2.1 1.2-2.1 2.7V21h-4V9.75Z" />},
  {name: 'Facebook', href: '', icon: <path fill="currentColor" d="M13.7 22v-8.5h2.9l.5-3.5h-3.4V7.8c0-1 .4-1.8 1.9-1.8h1.7V2.9c-.4-.1-1.4-.2-2.5-.2-2.7 0-4.6 1.6-4.6 4.7V10h-3v3.5h3V22h3.5Z" />},
];

const WORD = 'CONNECTED VENTURES';
const TONES = ['#8a7b74', '#33201a']; // the logo's two browns: solid at rest, second tone on hover
const SWEEP = 2; // seconds the effect takes to cross the word on a touch screen, out of every EVERY_TOUCH
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** One edge of a piece with a round knob, like the ones in the logo. s: 1 out, -1 in, 0 flat. */
export function edge(x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, s: number, tab: number) {
  const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  const P = (a: number, o: number) => `${(x0 + ux * a + nx * o).toFixed(1)} ${(y0 + uy * a + ny * o).toFixed(1)}`;
  if (!s) return `L${P(L, 0)}`;
  const m = L / 2, r = tab * .5, n = tab * .3, y = tab * .24 * s, sweep = s * (ux * ny - uy * nx) < 0 ? 1 : 0;
  return `L${P(m - n * 1.7, 0)}Q${P(m - n * .75, 0)} ${P(m - n, y)}A${r} ${r} 0 1 ${sweep} ${P(m + n, y)}Q${P(m + n * .75, 0)} ${P(m + n * 1.7, 0)}L${P(L, 0)}`;
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

type Piece = {path: Path2D; cx: number; cy: number; sx: number; sy: number; img: HTMLCanvasElement; alt: HTMLCanvasElement | null; a: number; hit: number};

function startWordmark(footer: HTMLElement) {
  const box = footer.querySelector<HTMLElement>('.ft-word')!;
  const label = box.querySelector<HTMLElement>('p')!;
  const canvas = box.querySelector('canvas')!;
  const g = canvas.getContext('2d')!;
  const touch = noHover();
  let pieces: Piece[] = [], whole: HTMLCanvasElement | null = null;
  let D = 1, W = 0, H = 0, pad = 0, raf = 0, last = 0, started = 0, visible = false, dead = false;
  const mouse = {x: 0, y: 0, on: false};

  const drawWord = (color: string) => {
    const c = makeCanvas((W + pad * 2) * D, (H + pad * 2) * D), k = c.getContext('2d')!;
    const style = getComputedStyle(label), size = parseFloat(style.fontSize), spacing = parseFloat(style.letterSpacing) || 0;
    k.scale(D, D);
    k.font = `800 ${size}px ${style.fontFamily}`;
    k.fillStyle = color;
    k.textAlign = 'left'; // the name is English on the Arabic pages too
    const base = pad + (H + k.measureText('H').actualBoundingBoxAscent) / 2;
    let x = pad;
    for (const ch of WORD) { k.fillText(ch, x, base); x += k.measureText(ch).width + spacing; }
    return c;
  };

  const build = () => {
    const r = label.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (!r.width) return;
    D = Math.min(touch && !iphoneLight() ? 3 : 2, devicePixelRatio || 1);
    W = r.width; H = r.height; pad = Math.ceil(H * .14);
    canvas.width = Math.ceil((W + pad * 2) * D);
    canvas.height = Math.ceil((H + pad * 2) * D);
    canvas.style.cssText = `left:${r.left - b.left - pad}px;top:${r.top - b.top - pad}px;width:${canvas.width / D}px;height:${canvas.height / D}px`;
    whole = drawWord(TONES[0]);
    const second = drawWord(TONES[1]);
    const cols = innerWidth <= 760 ? 20 : 26, rows = 2;
    // a little wider than the text box: negative letter-spacing lets the last S overhang it
    const top = pad - H * .02, w = (W + H * .06) / cols, h = H * 1.04 / rows, tab = Math.min(w, h) * .26, margin = tab * 1.4 + 3;
    const across = (i: number, j: number) => (i * 7 + j * 5 + i * j) % 3 ? 1 : -1, down = (i: number) => (i * 5 + 2) % 3 ? 1 : -1;
    pieces = Array.from({length: cols * rows}, (_, n) => {
      const i = n % cols, j = Math.floor(n / cols), x = pad + i * w, y = top + j * h;
      const path = new Path2D(`M${x} ${y}`
        + edge(x, y, x + w, y, 0, -1, j ? -down(i) : 0, tab)
        + edge(x + w, y, x + w, y + h, 1, 0, i < cols - 1 ? across(i, j) : 0, tab)
        + edge(x + w, y + h, x, y + h, 0, 1, j < rows - 1 ? down(i) : 0, tab)
        + edge(x, y + h, x, y, -1, 0, i ? -across(i - 1, j) : 0, tab) + 'Z');
      const sx = Math.floor((x - margin) * D), sy = Math.floor((y - margin) * D);
      const cut = (src: HTMLCanvasElement) => {
        const c = makeCanvas((w + margin * 2) * D, (h + margin * 2) * D), k = c.getContext('2d')!;
        k.setTransform(D, 0, 0, D, -sx, -sy);
        k.lineWidth = 1.6;
        k.fill(path); k.stroke(path); // the stroke overlaps neighbours, so no hairlines
        k.globalCompositeOperation = 'source-in';
        k.setTransform(1, 0, 0, 1, 0, 0);
        k.drawImage(src, -sx, -sy);
        return c;
      };
      return {path, cx: x + w / 2, cy: y + h / 2, sx, sy, img: cut(whole!), alt: (i + j) % 2 ? cut(second) : null, a: 0, hit: 0};
    });
    box.classList.add('is-ready');
    kick();
  };

  const put = (p: Piece, img: HTMLCanvasElement, scale: number) => {
    g.save();
    g.translate(p.cx * D, p.cy * D);
    g.scale(scale, scale);
    g.drawImage(img, p.sx - p.cx * D, p.sy - p.cy * D);
    g.restore();
  };

  const frame = (now: number) => {
    raf = 0;
    if (!whole) return;
    const dt = clamp((now - last) / 16.7, 0, 2);
    last = now;
    let {x, y, on} = mouse, busy = on;
    if (touch) { // no hover here, so the effect plays by itself
      const t = ((now - started) / 1000) % EVERY_TOUCH;
      on = t < SWEEP;
      x = pad + W * (t / SWEEP * 1.1 - .05);
      y = pad + H * (.5 + .25 * Math.sin(t * 5));
      busy = true;
    }
    const reach = Math.max(H * 1.15, 40);
    let open = false;
    for (const p of pieces) {
      p.hit = on && Math.hypot(p.cx - x, p.cy - y) < reach ? 26 : Math.max(0, p.hit - dt);
      p.a += ((p.hit > 0 ? 1 : 0) - p.a) * .14 * dt;
      if (p.a < .004 && !p.hit) p.a = 0;
      if (p.a > 0) open = true;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!open) g.drawImage(whole, 0, 0); // at rest the word is solid
    else {
      for (const p of pieces) {
        const s = 1 - .22 * Math.sin(Math.PI * clamp(p.a));
        put(p, p.img, s);
        if (p.alt && p.a) { g.globalAlpha = clamp(p.a); put(p, p.alt, s); g.globalAlpha = 1; }
      }
      g.save();
      g.scale(D, D);
      g.globalCompositeOperation = 'destination-out';
      g.lineWidth = Math.max(1.1, H * .026);
      for (const p of pieces) if (p.a > .2) { g.globalAlpha = clamp(p.a * 1.2 - .2); g.stroke(p.path); }
      g.restore();
    }
    if (visible && (busy || open)) kick();
  };
  function kick() { if (!raf && !dead) raf = requestAnimationFrame(frame); }

  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
    kick();
  };
  const leave = () => { mouse.on = false; kick(); };
  const io = new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !visible) started = performance.now();
    visible = en.isIntersecting;
    if (visible) kick();
  });
  const ro = new ResizeObserver(build);
  document.fonts.load(`800 40px ${getComputedStyle(label).fontFamily}`, WORD).catch(() => {}).then(() => {
    if (dead) return;
    ro.observe(label);
    // the page covers the sticky footer, so watch the end of the page instead of the footer
    io.observe(footer.previousElementSibling ?? footer);
  });
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerleave', leave);
  return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); box.removeEventListener('pointermove', move); box.removeEventListener('pointerleave', leave); };
}

/** Knobs of the page that hang over the footer; they stay attached to the page as it lifts. */
function drawKnobs(svg: SVGSVGElement) {
  const w = svg.clientWidth, small = innerWidth <= 760, n = small ? 2 : Math.max(2, Math.round(w / 420)), t = small ? 13 : 25;
  // on Contact the page ends in two colours, so each knob takes the one above it
  const aside = document.querySelector<HTMLElement>('.page-contact .ct-a');
  const rtl = document.documentElement.dir === 'rtl'; // the brown half is on the right
  const split = aside && aside.offsetWidth < w ? rtl ? w - aside.offsetWidth : aside.offsetWidth : 0; // not the rect: the half is still sliding in when this first runs
  svg.innerHTML = Array.from({length: n}, (_, i) => {
    let c = (i + .5) * w / n;
    if (split && Math.abs(c - split) < t * 1.6) c = split + (c < split ? -1.6 : 1.6) * t; // never across the two colours
    return `<path d="M${c - t} -1L${c - t} 0${edge(c - t, 0, c + t, 0, 0, 1, 1, t)}L${c + t} -1Z"${split && c < split !== rtl ? ' style="fill:var(--brown)"' : ''}/>`;
  }).join('');
}

export function SiteFooter() {
  const {t: {footer}, to} = useLang();
  const root = useRef<HTMLElement>(null);
  const knobs = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const footer = root.current!, svg = knobs.current!;
    const fit = () => { lift(); footer.classList.toggle('cgf--tall', footer.offsetHeight > innerHeight); drawKnobs(svg); };
    const ro = new ResizeObserver(fit);
    ro.observe(footer);
    // the footer stays mounted between pages; a new page changes the size of main, and maybe its colours
    const main = footer.parentElement?.querySelector('main');
    if (main) ro.observe(main);
    addEventListener('resize', fit);
    // the page's round corners are there only once it lifts: before that they would show the footer behind them
    const lift = () => main?.classList.toggle('is-lifted', main.getBoundingClientRect().bottom < innerHeight - 1);
    addEventListener('scroll', lift, {passive: true}); lift();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop = calm ? undefined : startWordmark(footer);
    return () => { ro.disconnect(); removeEventListener('resize', fit); removeEventListener('scroll', lift); stop?.(); };
  }, []);

  const toTop = () => scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});

  return (
    <>
      <div className="ft-knobs" aria-hidden="true"><svg ref={knobs} /></div>
      <footer ref={root} className={`ft${STANDARD.footerWord ? ' std-word' : ''} ${display.variable} ${text.variable}`}>
        <div className="ft-top">
          <div>
            <div className="ft-id"><img src="/assets/logo.svg" alt="" /><h2 lang="en" dir="ltr">Connected Ventures</h2></div>
            <p className="ft-tag">{footer.tag}</p>
            <a className="ft-group" href="https://www.connected.group" target="_blank" rel="noopener noreferrer">{footer.group}Connected Group<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
            <div className="ft-social">
              {SOCIAL.map(({name, href, icon}) => {
                const svg = <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>;
                return href
                  ? <a key={name} href={href} aria-label={name} target="_blank" rel="noopener noreferrer">{svg}</a>
                  : <span key={name} role="img" aria-label={name}>{svg}</span>;
              })}
            </div>
          </div>
          <div className="ft-col ft-companies">
            <h3>{footer.companies}</h3>
            <ul>{COMPANIES.map(([name, color]) => <li key={name}><a href={COMPANY_SITES[name]} target="_blank" rel="noopener noreferrer" lang="en" dir="ltr" data-text={`Connected ${name}`} style={{'--c': color} as CSSProperties}><span>Connected {name}</span></a></li>)}</ul>
          </div>
          <div className="ft-col">
            <h3>{footer.support}</h3>
            <ul><li><Link href={to('/contact')}>{footer.connect}</Link></li></ul>
          </div>
        </div>
        <div className="ft-bar"><span>© 2026 Connected Ventures. <span style={{display: 'inline-block'}}>{footer.rights}</span></span><button type="button" onClick={toTop}>{footer.top} <span className="ft-up">↑</span></button></div>
        <div className="ft-word" aria-hidden="true"><p lang="en" dir="ltr">{WORD}</p><canvas /></div>
      </footer>
    </>
  );
}
