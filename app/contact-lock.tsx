'use client';
import {useEffect, useRef, useState} from 'react';
import type {FormEvent, ReactNode} from 'react';
import {useLang} from './lang';
import FormAlert from './form-alert';
import type {FormAlertState} from './form-alert';
import {edge} from './site-footer';
import './contact-lock.css';
import './form-alert.css';

/*
  Connect page: two halves that lock into each other. On the click, puzzle pieces fall into the
  brown half and build a wall with six gaps, one per form field. An answer sends a copper piece
  from the form into its gap; a sent message lights the whole wall. app/api/contact sends it. Hover or tap a piece and it jumps.
  Reduced motion shows the finished wall, and answers simply appear in their gaps.
*/
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'connect@connected.group';
const ADDRESS = 'Al Khibeesi, Al Shallah street, Al Ain, Abu Dhabi UAE';
// details and icons as on connected.group/connect; the address is written in the language of the page (copy.ts)
const DETAILS: {text: string; href: string; box: string; icon: string}[] = [
  {text: '+971 3 733 3677', href: 'tel:+97137333677', box: '2 2 20 20', icon: 'M20 15.5c-1.25 0-2.45-.2-3.57-.57-.35-.11-.74-.03-1.02.24l-2.2 2.2c-2.83-1.44-5.15-3.75-6.59-6.59l2.2-2.21c.28-.26.36-.65.25-1C8.7 6.45 8.5 5.25 8.5 4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1 0 9.39 7.61 17 17 17 .55 0 1-.45 1-1v-3.5c0-.55-.45-1-1-1zM19 12h2c0-4.97-4.03-9-9-9v2c3.87 0 7 3.13 7 7zm-4 0h2c0-2.76-2.24-5-5-5v2c1.66 0 3 1.34 3 3z'},
  {text: EMAIL, href: 'mailto:' + EMAIL, box: '0 -2.26 22.68 22.68', icon: 'M22.68 0L0 0L0 18.15L22.68 18.15L22.68 0ZM20.42 4.54L11.34 10.21L2.27 4.54L2.27 2.27L11.34 7.94L20.42 2.27L20.42 4.54Z'},
  {text: '', href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ADDRESS), box: '-2.55 0 23.82 23.82', icon: 'M9.36 0C6.88 0 4.5 0.99 2.74 2.74C0.99 4.5 0 6.88 0 9.36C0 11.38 0.66 13.36 1.89 14.97C1.89 14.97 2.14 15.31 2.18 15.36L9.36 23.82L16.54 15.35C16.57 15.31 16.83 14.97 16.83 14.97C18.06 13.35 18.72 11.38 18.71 9.36C18.71 6.88 17.72 4.5 15.97 2.74C14.22 0.99 11.84 0 9.36 0ZM9.36 12.76C8.68 12.76 8.03 12.56 7.47 12.19C6.91 11.81 6.47 11.28 6.21 10.66C5.96 10.04 5.89 9.35 6.02 8.69C6.15 8.03 6.48 7.43 6.95 6.95C7.43 6.48 8.03 6.15 8.69 6.02C9.35 5.89 10.04 5.96 10.66 6.21C11.28 6.47 11.81 6.91 12.19 7.47C12.56 8.03 12.76 8.68 12.76 9.36C12.76 10.26 12.4 11.12 11.76 11.76C11.12 12.4 10.26 12.76 9.36 12.76Z'},
];

const CLICK = .93;               // seconds from the start of the lock to the click, see ct-left in the css
const KNOB = .3;                 // knob size, as a share of the piece
const TONES = ['#46332d', '#4d3932', '#412e28'], COPPER = '#a06a47', GLOW = '#d59a72', BROWN = '#33201a', DASH = '#5d463c';
const WALL = ['......x', '.x..x.x', 'x.xx.xx', '.xx.xxx']; // the wall in the Figma; wider screens repeat it
const GAPS = [[4, 2], [1, 2], [5, 1], [3, 3], [2, 1], [0, 3]];   // column, row of each field's gap, in the order of the form

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function blend(a: string, b: string, t: number) {
  const at = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16), k = clamp(t);
  return `rgb(${[1, 3, 5].map(i => Math.round(mix(at(a, i), at(b, i), k))).join()})`;
}

/** A piece w x h; signs [top, right, bottom, left]: 1 knob, -1 socket, 0 flat */
function outline(w: number, h: number, [t, r, b, l]: number[], tab: number) {
  return 'M0 0' + edge(0, 0, w, 0, 0, -1, t, tab) + edge(w, 0, w, h, 1, 0, r, tab) + edge(w, h, 0, h, 0, 1, b, tab) + edge(0, h, 0, 0, -1, 0, l, tab) + 'Z';
}
const down = (c: number, r: number) => (c * 3 + r * 5 + (c * r & 1) + 40) % 2 ? 1 : -1;
const across = (c: number, r: number) => (c * 5 + r * 3 + 1 + (c & r) + 40) % 2 ? 1 : -1;
const pieceAt = (c: number, r: number, u: number) => new Path2D(outline(u, u, [-down(c, r - 1), across(c, r), down(c, r), -across(c - 1, r)], u * KNOB));

/** Upright phones put the halves one above the other, see contact-lock.css */
const stacked = (half: HTMLElement) => half.offsetWidth >= half.parentElement!.offsetWidth;

type Piece = {c: number; r: number; path: Path2D; tone: string; y: number; v: number; wait: number; warm: number; lean: number};
type Gap = {c: number; r: number; path: Path2D; full: boolean; k: number; glow: number; locked: number};

function startWall(half: HTMLElement, fields: (HTMLInputElement | HTMLTextAreaElement)[], calm: boolean) {
  const canvas = half.querySelector('canvas')!, g = canvas.getContext('2d')!, text = half.querySelector<HTMLElement>('ul')!;
  let W = 0, H = 0, u = 0, top = 0, cols = 7, D = 1;
  let pieces: Piece[] = [], raf = 0, last = 0, now = 0, seen = false, focus = -1;
  let built = calm ? -9 : Infinity, sent = Infinity, idle = 0; // built: when the pieces started to fall
  const gaps: Gap[] = GAPS.map(([c, r]) => ({c, r, path: new Path2D(), full: false, k: 0, glow: 0, locked: -9}));
  const mouse = {x: -1, y: -1, on: false};

  const jump = (p: Piece, speed: number) => { p.v = -u * speed; p.y = -.01; p.lean = Math.random() > .5 ? 1 : -1; };
  const hit = (x: number, y: number) => pieces.find(p => !p.y && !p.v && Math.floor(x / u) === p.c && Math.floor((y - top) / u) === p.r);

  const paint = (path: Path2D, x: number, y: number, color: string, turn = 0, scale = 1, up = 0) => {
    const body = (dx: number, dy: number) => { g.translate(x + u / 2 + dx, y + u / 2 + dy); g.rotate(turn); g.scale(scale, scale); g.translate(-u / 2, -u / 2); };
    if (up > 0) { g.save(); body(up * .12, up * .5); g.globalAlpha = .38; g.fillStyle = '#120906'; g.fill(path); g.restore(); }
    g.save(); body(0, 0);
    g.fillStyle = color; g.fill(path); g.lineWidth = 2.5; g.strokeStyle = BROWN; g.stroke(path);
    g.restore();
  };

  const draw = (dt: number) => {
    now += dt;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const since = now - sent, light = (c: number, r: number) => since > 0 && since < 2.4 ? Math.sin(clamp((since - (cols - c + 3 - r) * .07) / .75) * Math.PI) : 0;

    // now and then one jumps by itself, but not while somebody is typing
    if (now - built > 3.2 && focus < 0 && !calm && (idle -= dt) < 0) {
      idle = 1.8;
      const p = pieces[Math.floor(Math.random() * pieces.length)];
      if (p && !p.y && !p.v) jump(p, 5.2);
    }
    if (mouse.on) { const p = hit(mouse.x, mouse.y); if (p) jump(p, 7.5); }
    for (const p of pieces) {
      if (now >= built && (p.wait -= dt) <= 0 && (p.y < 0 || p.v)) {
        p.v += u * 34 * dt; p.y += p.v * dt;
        if (p.y >= 0) { p.y = 0; p.v = p.v > u * 3 ? -p.v * .24 : 0; }
      }
      p.warm += ((p.y < -2 ? 1 : 0) - p.warm) * (1 - Math.exp(-dt * (p.y < -2 ? 14 : 4)));
    }
    const put = (p: Piece) => {
      const s = light(p.c, p.r);
      let x = p.c * u, y = top + p.r * u + p.y - s * u * .18, warm = Math.max(p.warm * .85, s);
      for (const q of gaps) { // the neighbours feel an answer click in
        const t = now - q.locked, d = Math.hypot(p.c - q.c, p.r - q.r);
        if (t < .5 && d < 1.6) { const n = Math.sin(t / .5 * Math.PI) * .07; x += (p.c - q.c) / d * n * u; y += (p.r - q.r) / d * n * u; warm = Math.max(warm, n * 4); }
      }
      paint(p.path, x, y, blend(p.tone, COPPER, warm), p.lean * clamp(-p.y / (u * 1.2)) * .22);
    };
    pieces.filter(p => p.y > -1).forEach(put);

    const shown = calm ? 1 : clamp((now - built - 1.5) / .6);
    for (const q of gaps) {
      const before = q.k;
      q.k = calm ? +q.full : clamp(q.k + (q.full ? dt / .8 : -dt / .45));
      if (q.full && q.k === 1 && before < 1 && !calm) q.locked = now;
      q.glow += ((gaps.indexOf(q) === focus ? 1 : 0) - q.glow) * (calm ? 1 : 1 - Math.exp(-dt * 8));
      if (q.k === 1 || !shown) continue;
      g.save(); g.translate(q.c * u, top + q.r * u);
      g.globalAlpha = q.glow * .22 * shown; g.fillStyle = COPPER; g.fill(q.path);
      g.globalAlpha = shown; g.setLineDash([5, 6]); g.lineWidth = 1.5 + q.glow; g.strokeStyle = blend(DASH, GLOW, q.glow); g.stroke(q.path);
      g.restore();
    }
    pieces.filter(p => p.y <= -1 && p.y > -H).sort((a, b) => b.y - a.y).forEach(put);
    for (const q of gaps) if (q.k > 0) {
      const e = 1 - (1 - q.k) ** 3, up = q.k < 1 ? Math.sin(Math.PI * e) : 0, s = light(q.c, q.r);
      const wide = !stacked(half), rtl = document.documentElement.dir === 'rtl', fromX = wide ? rtl ? -u * 1.4 : W + u * .4 : W / 2 - u / 2, fromY = wide ? H / 2 - u / 2 : H + u * .4; // where the big knob is
      paint(q.path, mix(fromX, q.c * u, e), mix(fromY, top + q.r * u, e) - up * u * .7 - s * u * .18, blend(COPPER, GLOW, s), (1 - e) * 1.5, 1 + up * .18, up * u);
    }
  };

  const loop = (t: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; draw(dt); };
  const run = () => { // only while it is on the screen
    const on = seen && !document.hidden && !calm;
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const resize = () => {
    if (!half.clientWidth || !half.clientHeight) return; // hidden while the page changes
    W = half.clientWidth; H = half.clientHeight; D = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * D; canvas.height = H * D;
    const free = H - (text.getBoundingClientRect().bottom - half.getBoundingClientRect().top) - 14;
    u = Math.max(24, Math.min(W / 7, free / 3.75)); top = H - u * 3.75; cols = Math.ceil(W / u - .01);
    const old = new Map(pieces.map(p => [p.c + ',' + p.r, p]));
    pieces = [];
    for (let r = 3; r >= 0; r--) for (let c = 0; c < cols; c++) if (WALL[r][c % 7] === 'x') {
      const was = old.get(c + ',' + r), fresh = {y: calm || now > built + 3 ? 0 : -(H + u * 2), v: 0, wait: (3 - r) * .2 + (c * 5 % 7) * .075, warm: 0, lean: (c + r) % 2 ? 1 : -1};
      pieces.push({...(was ?? fresh), c, r, tone: TONES[(c * 2 + r * 3) % 3], path: pieceAt(c, r, u)});
    }
    gaps.forEach(q => { q.path = pieceAt(q.c, q.r, u); });
    draw(0);
  };

  const place = (e: PointerEvent) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const move = (e: PointerEvent) => { [mouse.x, mouse.y] = place(e); mouse.on = !calm && e.pointerType === 'mouse' && mouse.x >= 0 && mouse.x < W && mouse.y < H; };
  const tap = (e: PointerEvent) => { if (calm || e.pointerType === 'mouse') return; const [x, y] = place(e), p = hit(x, y); if (p) jump(p, 7.5); };
  const still = () => { if (calm) draw(0); };
  const answer = (i: number) => { gaps[i].full = !!fields[i].value.trim() && fields[i].checkValidity(); still(); };
  const off = new AbortController(), on = {signal: off.signal};
  fields.forEach((f, i) => {
    f.addEventListener('focus', () => { focus = i; still(); }, on);
    f.addEventListener('blur', () => { focus = -1; answer(i); }, on);
    f.addEventListener('change', () => answer(i), on);
    answer(i); // the browser may have kept the answers from the last visit
  });
  addEventListener('pointermove', move, {...on, passive: true});
  half.addEventListener('pointerdown', tap, on);
  document.addEventListener('visibilitychange', run, on);
  const ro = new ResizeObserver(resize), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
  resize(); ro.observe(half); io.observe(half);
  return {
    build() { if (built === Infinity) built = now; },
    light() { fields.forEach((_, i) => answer(i)); if (!calm) sent = now; },
    stop() { cancelAnimationFrame(raf); off.abort(); ro.disconnect(); io.disconnect(); },
  };
}

type Errors = {name?: string; email?: string};

function Field({label, wide, error, errorId, children}: {label: string; wide?: boolean; error?: string; errorId?: string; children: ReactNode}) {
  return <div className={'ct-f' + (wide ? ' is-wide' : '')}><label><span>{label}</span>{children}</label>{error && <p id={errorId}>{error}</p>}</div>;
}

export function ContactLock() {
  const root = useRef<HTMLElement>(null), play = useRef<(sent: boolean) => void>(() => {});
  const [alert, setAlert] = useState<FormAlertState | null>(null), [errors, setErrors] = useState<Errors>({});
  const busy = useRef(false), clear = useRef(0);
  const {t: {contact: copy}, lang, ar} = useLang();

  useEffect(() => {
    const sec = root.current!, halves = Array.from(sec.querySelectorAll<HTMLElement>('.ct-half'));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wall = startWall(halves[0], Array.from(sec.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.ct-f :is(input,textarea)')), calm);
    let timer = 0;
    const shape = () => halves.forEach((half, i) => {
      const w = half.clientWidth, h = half.clientHeight, wide = !stacked(half), s = i ? -1 : 1;
      if (!w || !h) return; // hidden while the page changes
      const signs = wide ? (i === 0) !== ar ? [0, s, 0, 0] : [0, 0, 0, s] : [i ? s : 0, 0, i ? 0 : s, 0];
      half.querySelector('path')!.setAttribute('d', outline(w, h, signs, wide ? Math.min(128, h * .15) : 64));
    });
    play.current = sent => {
      sec.classList.remove('is-locking'); void sec.offsetWidth; sec.classList.add('is-locking');
      clearTimeout(timer);
      timer = window.setTimeout(() => sent ? wall.light() : wall.build(), calm ? 0 : CLICK * 1000);
    };
    const ro = new ResizeObserver(shape);
    halves.forEach(h => ro.observe(h));
    shape(); play.current(false);
    return () => { clearTimeout(timer); ro.disconnect(); wall.stop(); };
  }, [ar]);

  useEffect(() => () => clearTimeout(clear.current), []);

  const read = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;
  function check({name, email}: Record<string, string>): Errors {
    const mail = email.trim(), right = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail);
    return {name: name.trim() ? undefined : copy.errors.name, email: right ? undefined : mail ? copy.errors.format : copy.errors.email};
  }
  // a marked field lets go as soon as it is right
  function input(e: FormEvent<HTMLFormElement>) {
    if (!errors.name && !errors.email) return;
    const now = check(read(e.currentTarget));
    setErrors({name: errors.name && now.name, email: errors.email && now.email});
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    const form = e.currentTarget, data = read(form), wrong = check(data), {alerts} = copy;
    setErrors(wrong);
    if (wrong.name || wrong.email) {
      setAlert({kind: 'check', title: alerts.check, text: [wrong.name, wrong.email].filter(Boolean).join(copy.errors.and) + '.'});
      form.querySelector<HTMLInputElement>(`[name="${wrong.name ? 'name' : 'email'}"]`)!.focus();
      return;
    }
    busy.current = true;
    setAlert({kind: 'sending', title: alerts.sending[0], text: alerts.sending[1]});
    try {
      const r = await fetch('/api/contact', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({...data, lang})});
      if (!r.ok) throw new Error(String(r.status));
      play.current(true); // the halves lock and the wall lights up with the answers in it, then the form empties
      setAlert({kind: 'sent', title: alerts.sent[0], text: alerts.sent[1]});
      clear.current = window.setTimeout(() => { form.reset(); busy.current = false; }, 3500);
    } catch {
      setAlert({kind: 'failed', title: alerts.failed[0], text: alerts.failed[1], email: EMAIL});
      busy.current = false;
    }
  }

  return (
    <section ref={root} className="ct">
      <div className="ct-half ct-a">
        <svg aria-hidden="true"><path /></svg>
        <div className="ct-wall" aria-hidden="true"><canvas /></div>
        <div className="ct-in">
          <h1>{copy.title}</h1>
          <ul>{DETAILS.map(d => <li key={d.icon}><a href={d.href} {...(d.href.startsWith('https') ? {target: '_blank', rel: 'noopener noreferrer'} : {})}><svg viewBox={d.box} aria-hidden="true"><path fill="currentColor" d={d.icon} /></svg><span dir={d.text ? 'ltr' : undefined}>{d.text || copy.address}</span></a></li>)}</ul>
        </div>
      </div>
      <div className="ct-half ct-b">
        <svg aria-hidden="true"><path /></svg>
        <form className="ct-in" noValidate onSubmit={submit} onInput={input}>
          <Field label={copy.name} error={errors.name} errorId="ct-name-error"><input name="name" autoComplete="name" required maxLength={200} aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name && 'ct-name-error'} /></Field>
          <Field label={copy.phone}><input name="phone" type="tel" dir={ar ? 'ltr' : undefined} autoComplete="tel" maxLength={60} /></Field>
          <Field label={copy.email} error={errors.email} errorId="ct-email-error"><input name="email" type="email" dir={ar ? 'ltr' : undefined} autoComplete="email" required maxLength={200} aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email && 'ct-email-error'} /></Field>
          <Field label={copy.company}><input name="company" autoComplete="organization" maxLength={200} /></Field>
          <Field label={copy.interest} wide><input name="interest" autoComplete="off" maxLength={300} /></Field>
          <Field label={copy.inquiry} wide><textarea name="inquiry" rows={2} autoComplete="off" maxLength={5000} /></Field>
          <div className="ct-send"><button type="submit" disabled={alert?.kind === 'sending'}>{copy.send}</button></div>
          {/* for robots only: people never see it, and a message that fills it is dropped */}
          <div className="ct-trap" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
        </form>
        <FormAlert alert={alert} onClose={() => setAlert(null)} closeLabel={copy.alerts.close} />
      </div>
    </section>
  );
}
