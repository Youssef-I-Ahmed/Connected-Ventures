// Folding header (switch: navFold), from 768px up: past the top the logo leaves and the nav gathers into one round button in
// the corner, with this site's own mark in it. Pointing at it, a tap or Enter pours the pages out beside it, the nearest word
// first, and the language button under it. The same idea on every site: docs/SITE-STANDARDS.md in connectedgroup-web.
// Styles: app/standard.css, "Folding header".
import {EVERY_TOUCH} from './standard';

/** Runs the icon's parts, and brings each one to rest at the end of its own round. */
export function iconMotion(btn: HTMLElement) {
  let moving = false;
  btn.addEventListener('animationiteration', (e) => {
    if (moving) return;
    const part = e.target as SVGElement;
    part.style.animationPlayState = 'paused';
    part.getAnimations().forEach((a) => (a.currentTime = 0)); // the event comes a frame or two late: rest exactly on the drawing
  });
  return (on: boolean) => {
    moving = on;
    if (on) btn.querySelectorAll<SVGElement>('.lines .m').forEach((p) => (p.style.animationPlayState = 'running'));
  };
}

/** Touch screens have no hover, so the icon plays by itself every few seconds (EVERY_TOUCH) while ready(); keep() = something else wants it running. */
export function playByItself(move: (on: boolean) => void, ready: () => boolean, keep: () => boolean = () => false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let rest = 0;
  const play = () => {
    if (document.hidden || !ready()) return;
    move(true);
    clearTimeout(rest);
    rest = window.setTimeout(() => keep() || move(false), 1600);
  };
  const first = window.setTimeout(play, 1200), loop = window.setInterval(play, EVERY_TOUCH * 1000);
  return () => { clearTimeout(first); clearTimeout(rest); clearInterval(loop); };
}

type Parts = {host: HTMLElement; nav: HTMLElement; lang?: HTMLElement | null; mark: string};
export function foldNav({host, nav, lang, mark}: Parts) {
  const ar = document.documentElement.lang === 'ar';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fold-btn';
  btn.innerHTML = mark;
  const label = (on: boolean) => {
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', ar ? (on ? 'إخفاء الصفحات' : 'عرض الصفحات') : on ? 'Hide pages' : 'Show pages');
  };
  label(false);
  host.prepend(btn);
  host.setAttribute('data-folds', '');
  const words = [...nav.children] as HTMLElement[];
  [...words].reverse().forEach((a, i) => a.style.setProperty('--d', `${i * 0.03}s`));

  // how far each piece travels from its own place to the button, measured with everything at rest
  const pieces = [btn, nav, lang].filter(Boolean) as HTMLElement[];
  const measure = () => {
    if (!wide.matches) return;
    pieces.forEach((p) => {
      p.style.transition = 'none';
      p.style.translate = p.style.scale = 'none';
    });
    const b = btn.getBoundingClientRect(),
      n = nav.getBoundingClientRect(),
      rtl = document.documentElement.dir === 'rtl';
    const put = (name: string, px: number) => host.style.setProperty(name, `${px}px`);
    put('--nav-x', rtl ? b.right + 8 - n.left : b.left - 8 - n.right);
    put('--nav-y', b.top + b.height / 2 - n.top - n.height / 2);
    if (lang) {
      const l = lang.getBoundingClientRect();
      put('--lang-x', b.left + b.width / 2 - l.left - l.width / 2);
      put('--lang-y', b.bottom + 8 - l.top);
    }
    pieces.forEach((p) => {
      p.style.removeProperty('translate');
      p.style.removeProperty('scale');
      void p.offsetWidth;
      p.style.removeProperty('transition');
    });
  };
  const wide = matchMedia('(min-width: 768px)');
  let stopped = false;
  measure();
  document.fonts.ready.then(() => !stopped && measure());
  addEventListener('resize', measure);

  let folded = false,
    open = false,
    leaving = 0,
    finger = false;
  // lines: the icon moves while the header folds and for as long as it is open, then each part finishes its round and rests
  const move = iconMotion(btn);
  const show = (on: boolean) => {
    clearTimeout(leaving);
    on = on && folded;
    if (on === open) return;
    open = on;
    host.toggleAttribute('data-fold-open', on);
    move(on);
    label(on);
  };
  const inside = (t: EventTarget | null) => pieces.some((p) => p.contains(t as Node));
  const enter = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') show(true);
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    clearTimeout(leaving);
    leaving = window.setTimeout(() => show(false), 320);
  };
  const down = (e: PointerEvent) => {
    finger = e.pointerType === 'touch';
    if (!inside(e.target)) show(false);
  };
  const click = (e: MouseEvent) => show(e.detail && !finger ? true : !open); // a mouse has already opened it by pointing
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !open) return;
    if (inside(document.activeElement)) btn.focus();
    show(false);
  };
  const out = (e: FocusEvent) => {
    if (e.relatedTarget && !host.contains(e.relatedTarget as Node)) show(false);
  };
  pieces.forEach((p) => {
    p.addEventListener('pointerenter', enter);
    p.addEventListener('pointerleave', leave);
  });
  btn.addEventListener('click', click);
  const still = matchMedia('(hover: none)').matches ? playByItself(move, () => folded && !open, () => open) : null; // iPad
  document.addEventListener('pointerdown', down);
  document.addEventListener('keydown', key);
  host.addEventListener('focusout', out);

  return {
    btn,
    /** true where the header folds; narrower screens keep the header that hides and comes back */
    wide: () => wide.matches,
    set(on: boolean) {
      on = on && wide.matches;
      if (on === folded) return;
      folded = on;
      if (!on) show(false);
      host.toggleAttribute('data-folded', on);
      move(on);
      if (on) setTimeout(() => open || move(false), 900);
    },
    stop() {
      stopped = true;
      clearTimeout(leaving);
      still?.();
      removeEventListener('resize', measure);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
      host.removeEventListener('focusout', out);
      pieces.forEach((p) => {
        p.removeEventListener('pointerenter', enter);
        p.removeEventListener('pointerleave', leave);
      });
      ['data-folds', 'data-folded', 'data-fold-open'].forEach((a) => host.removeAttribute(a));
      btn.remove();
    },
  };
}

/** Phones' small menu: a touch anywhere else puts it away, and that touch does nothing more (it must not follow a link lying under it). */
export function tapAway(isOpen: () => boolean, inside: string, close: () => void) {
  let at = -1e4;
  const down = (e: PointerEvent) => {
    at = -1e4;
    if (!isOpen() || (e.target as Element).closest(inside)) return;
    at = e.timeStamp;
    close();
  };
  const click = (e: MouseEvent) => { if (e.timeStamp - at < 600) { e.preventDefault(); e.stopPropagation(); } at = -1e4; };
  document.addEventListener('pointerdown', down);
  document.addEventListener('click', click, true);
  return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('click', click, true); };
}
