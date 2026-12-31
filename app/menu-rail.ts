/**
 * Phones: the drawing that runs beside the links in the small menu, as the waves do on Connected Flow.
 * Connected Ventures: one puzzle piece for each page. They drop, lock, and every 3 seconds open and lock again.
 * It comes in with the card, then plays one round every few seconds. With "reduce motion" on it stands still.
 */
type Attrs = Record<string, string | number>;
type Options = {
  card: HTMLElement; // what the links stand in
  isOpen: () => boolean;
  watch?: HTMLElement; // whose class says that it is open
  every: number; // seconds between two rounds
};
const W = 56; // the drawing's strip, at the side the words start from
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const back = (x: number) => { x = clamp(x) - 1; return 1 + 2.4 * x ** 3 + 1.4 * x ** 2; }; // goes a little past its place, then rests
const bell = (x: number, s: number) => Math.exp(-((x / s) ** 2));
const make = (parent: Element, tag: string, attrs: Attrs = {}) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  parent.append(el);
  return el;
};
const set = (el: Element, attrs: Attrs) => { for (const k in attrs) { const v = attrs[k]; el.setAttribute(k, typeof v === 'number' ? v.toFixed(2) : v); } };

/** Draws it in the card while the menu is open, and takes it away after. Returns what stops it. */
export function menuRail({ card, isOpen, watch = card, every }: Options) {
  const phone = matchMedia('(max-width: 767px)'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = () => [...card.querySelectorAll<HTMLElement>('a')];
  const current = () => { const i = links().findIndex((l) => l.hasAttribute('aria-current')); return i < 0 ? -9 : i; }; // no page of the menu: out of sight
  let svg: Element | null = null, raf = 0, gone = 0, shown = false;
  const clear = () => { cancelAnimationFrame(raf); clearTimeout(gone); svg?.remove(); svg = null; };
  const sync = () => {
    const open = isOpen() && phone.matches;
    if (open === shown) return;
    shown = open;
    if (!open) { gone = window.setTimeout(clear, 500); return; } // the card is still closing
    clear();
    const h = card.scrollHeight, ys = links().map((l) => l.offsetTop + l.offsetHeight / 2);
    svg = make(card, 'svg', { class: 'menu-rail', width: W, height: h, viewBox: `0 0 ${W} ${h}`, 'aria-hidden': 'true' });
    const frame = draw(svg, ys, W, h, every), start = performance.now();
    let at = current(), before = start;
    if (still) return frame(1, at);
    const tick = (now: number) => {
      const to = current(), dt = Math.max(0, now - before) / 1000;
      before = now;
      at = Math.abs(to - at) < 0.002 ? to : at + (to - at) * (1 - Math.exp(-dt * 9));
      frame(Math.max(0, now - start) / 1000, at);
      raf = requestAnimationFrame(tick);
    };
    frame(0, at);
    raf = requestAnimationFrame(tick);
  };
  card.dataset.rail = '';
  const eye = new MutationObserver(sync);
  eye.observe(watch, { attributes: true, attributeFilter: ['class'] });
  phone.addEventListener('change', sync);
  sync();
  return () => { eye.disconnect(); phone.removeEventListener('change', sync); clear(); delete card.dataset.rail; };
}

/** Builds the shapes once; the function it returns places them: t = seconds since the menu opened, a = the row of the current page. */
function draw(svg: Element, ys: number[], w: number, h: number, every: number) {
  // 0..1 while a round of len seconds plays, -1 while it rests
  const beat = (t: number, len: number) => { const u = t - 1.1, v = u % every; return u >= 0 && v < len ? v / len : -1; };
  const p = ys[1] - ys[0], x0 = 18, x1 = 38, m = 28, r = 4.1, n = ys.length;
  const knob = (y: number, dir: number) => `L${m + dir * 1.9} ${y}A${r} ${r} 0 1 ${dir > 0 ? 0 : 1} ${m - dir * 1.9} ${y}`;
  const piece = (i: number) => `M${x0} ${-p / 2}${i ? knob(-p / 2, -1) : ''}L${x1} ${-p / 2}L${x1} ${p / 2}${i < n - 1 ? knob(p / 2, 1) : ''}L${x0} ${p / 2}Z`;
  // the ends are cut shorter, so that the column starts and stops with its words
  const cut = (d: string, i: number) => i === 0 ? d.replaceAll(` ${-p / 2}`, ` ${-p / 2 + 9}`) : i === n - 1 ? d.replaceAll(` ${p / 2}`, ` ${p / 2 - 9}`) : d;
  const els = ys.map((_, i) => make(svg, 'path', { d: cut(piece(i), i), stroke: '#33201a', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
  return (t: number, a: number) => {
    const u = beat(t, 1.9);
    els.forEach((el, i) => {
      const k = back((t - (n - 1 - i) * .08) / .55), near = bell(i - a, .5);
      // one joint opens, and the opening travels down: the pieces above it lift, the ones below give way
      const at = -1 + (n + 1) * u, open = u < 0 ? 0 : 3.4 * Math.tanh((i - at) * 2.2) * Math.sin(Math.PI * u) ** .5;
      el.setAttribute('transform', `translate(0 ${(ys[i] + open - (1 - k) * 60).toFixed(2)})`);
      const mix = (c: number[], d: number[]) => c.map((v, j) => Math.round(v + (d[j] - v) * near)), c = mix(i % 2 ? [138, 122, 115] : [188, 172, 162], [255, 250, 245]);
      set(el, { fill: `rgb(${c})`, opacity: clamp((t - (n - 1 - i) * .08) / .25) });
    });
  };
}
