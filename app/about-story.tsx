'use client';
import {useEffect, useRef} from 'react';
import * as THREE from 'three';
import {OUT} from './lift';
import {placeOf, scenes} from './one-scroll';
import {every, noHover} from './standard';
import {useLandscape} from './landscape';
import {piecePath, gridEdges} from './puzzle';
import {createStage, turning} from './stage3d';
import './about-story.css';
import {canvasFont, loadFont, useLang} from './lang';

/*
  About page story: a 4x3 board of real 3D puzzle pieces with the Connected
  infinity printed across it. Load: pieces fly in and lock. Scroll: the board
  comes to the middle and splits in two, each half turns over (Mission on one
  back, Vision on the other), then the halves lock into one board.
  Locked, the half under the mouse lifts out, and every few seconds (every() in standard.ts) one does it by itself.
  On a phone held sideways the board is 6x2, so each half is wide enough for its text.
  In Arabic the stage is mirrored (dir), so Mission is the right half; the picture on the board is not.
  All copy is in copy.ts.
*/
const KEY = 2.9, SKY = 1.6, DARK = '#4b403c'; // light, and the brown of the pieces
const LIFT = {near: .5, aside: .05, turn: .022}; // a lifted half: scene units, scene units, radians
const SCREENS = 4; // extra scroll, in screens

const c01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (p: number, a: number, b: number) => c01((p - a) / (b - a));
const ss = (x: number) => x * x * (3 - 2 * x);
const outC = (x: number) => 1 - Math.pow(1 - x, 3);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function shapeFrom(d: string, ox: number, oy: number, s: number) {
  const shape = new THREE.Shape(), t = d.match(/[MLCZ]|-?\d*\.?\d+/g)!; let i = 0;
  const P = (): [number, number] => [+t[i++] * s + ox, -(+t[i++]) * s + oy];
  while (i < t.length) {
    const c = t[i++];
    if (c === 'M') shape.moveTo(...P());
    else if (c === 'L') shape.lineTo(...P());
    else if (c === 'C') { const a = P(), b = P(), e = P(); shape.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]); }
  }
  return shape;
}

/** Copy is a pure function of scroll: heading rises out of its mask, body fades. */
function show(el: HTMLElement | null, i: number, o: number) { // i: 0..1 in, o: 0..1 out
  if (!el) return;
  const a = outC(i), z = o * o;
  el.style.visibility = i > 0 && o < 1 ? 'visible' : 'hidden';
  const h = el.querySelector<HTMLElement>('.hz-line>span'), b = el.querySelector<HTMLElement>('.hz-sub');
  if (h) h.style.transform = `translateY(${(1 - a) * 110 - z * 110}%)`;
  if (b) { b.style.opacity = String(a * (1 - o)); b.style.transform = `translateY(${(1 - a) * 18 - z * 14}px)`; }
}

type Piece = {
  m: THREE.Mesh; top: THREE.MeshLambertMaterial; back: THREE.MeshLambertMaterial; home: THREE.Vector3; d: number; half: number;
  hover: number; fly: THREE.Vector3; rot: THREE.Euler;  k: number;
};

export function AboutStory() {
  const {t: {about: copy}, ar, dir: way} = useLang();
  const low = useLandscape(); // rebuilds the board when the phone turns
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const hero = root.current!, box = stage.current!, canvas = canvasRef.current!;
    const q = (s: string) => hero.querySelector<HTMLElement>(s);
    const A = q('.s-about')!, Mi = q('.s-mission'), V = q('.s-vision');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, M = reduce ? 0 : 1;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const EVERY = every(), touch = noHover();
    const COLS = low ? 6 : 4, ROWS = low ? 2 : 3, HALF = COLS / 2;
    let raf = 0, dead = false;

    const key = new THREE.DirectionalLight(0xffe9d6, KEY);
    let view3d: ReturnType<typeof createStage>;
    try { view3d = createStage(canvas, {light: key}); }
    catch { hero.classList.add('is-flat'); return; } // no WebGL: the three texts read as a plain page
    const renderer = view3d.gl;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xf2f6ff, 0xd8d0cc, SKY));
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    key.position.set(-4, 6, 9); key.shadow.radius = 2; key.shadow.bias = -0.0008;
    Object.assign(key.shadow.camera, {left: -8, right: 8, top: 7, bottom: -7}); scene.add(key);
    const rim = new THREE.DirectionalLight(0xb07a55, 1.6); rim.position.set(6, -2, -4); scene.add(rim);
    scene.add(new THREE.AmbientLight(0x3a2519, 0.6));

    /* the printed picture */
    const pic = document.createElement('canvas'); pic.width = 2048; pic.height = Math.round(2048 * ROWS / COLS);
    const g = pic.getContext('2d')!, tex = new THREE.CanvasTexture(pic);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.repeat.set(1 / COLS, 1 / ROWS);
    const font = canvasFont(ar);
    const paint = (img?: HTMLImageElement) => {
      const W = pic.width, H = pic.height, grd = g.createRadialGradient(W * .5, H * .45, 50, W * .5, H * .5, W * .7);
      grd.addColorStop(0, '#f4efe9'); grd.addColorStop(1, '#d6cabe'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(80,50,30,${Math.random() * .035})`; g.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 3, 2 + Math.random() * 3); }
      if (img) { const w = low ? H * 1.36 : W * .78, h = w * (43.15 / 88.88); g.drawImage(img, (W - w) / 2, (H - h) / 2 - H * (low ? .06 : .03), w, h); }
      // matt paint shows no reflections, so the darkest brown is lifted instead
      g.globalCompositeOperation = 'lighten'; g.fillStyle = DARK; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#7a5340'; g.font = `700 46px ${font}`; g.textAlign = 'center';
      (g as CanvasRenderingContext2D & {letterSpacing: string}).letterSpacing = ar ? '0px' : '14px'; g.fillText(copy.print, W / 2, H * (low ? .92 : .86)); tex.needsUpdate = true;
    };
    paint();
    const logo = new Image(); logo.onload = () => !dead && paint(logo); logo.src = '/assets/logo.svg';
    loadFont(700, font, copy.print).then(() => !dead && logo.complete && paint(logo));

    /* pieces */
    let seed = 11; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280), R = (a: number, b: number) => a + rnd() * (b - a);
    const side = new THREE.MeshLambertMaterial({color: 0x7a5340});
    // once a half turns over, its seams take the half's own tone so the copy reads cleanly
    const sideOf = [side, side.clone()], bronze = side.color.clone(), tone = [new THREE.Color(0x463a35), new THREE.Color(0xa99482)];
    const board = new THREE.Group(), tilt = new THREE.Group(); tilt.add(board); scene.add(tilt);
    const pieces: Piece[] = gridEdges(COLS, ROWS, 4).map((e, i) => {
      const c = i % COLS, r = (i / COLS) | 0, cx = c + .5, cy = ROWS - r - .5, half = (c < HALF) === (way > 0) ? 0 : 1; // 0: Mission
      const geo = new THREE.ExtrudeGeometry(shapeFrom(piecePath(100, 100, e, 17), c, ROWS - r, .01),
        {depth: .14, bevelEnabled: true, bevelThickness: .03, bevelSize: .022, bevelSegments: 3, curveSegments: 14});
      geo.translate(-cx, -cy, -.07);
      // the cap group holds the back cap first, then the front one: give the back its own material
      const cap = geo.groups[0], sides = geo.groups[1], n = geo.getAttribute('normal');
      let split = cap.start; while (split < cap.start + cap.count && n.getZ(split) < 0) split += 3;
      geo.clearGroups();
      geo.addGroup(cap.start, split - cap.start, 2); geo.addGroup(split, cap.start + cap.count - split, 0); geo.addGroup(sides.start, sides.count, 1);
      const top = new THREE.MeshLambertMaterial({map: tex, emissive: 0xb07a55, emissiveIntensity: 0});
      const back = new THREE.MeshLambertMaterial({color: half ? 0xcfc0b1 : DARK, emissive: 0xb07a55, emissiveIntensity: 0});
      const m = new THREE.Mesh(geo, [top, sideOf[half], back]); m.castShadow = m.receiveShadow = true; m.userData.i = i; board.add(m);
      const home = new THREE.Vector3(cx - COLS / 2, cy - ROWS / 2, 0);
      return {
        m, top, back, home, d: rnd(), half, hover: 0, k: home.length(),
        fly: new THREE.Vector3(R(-7, 7), R(-5, 5), R(-4, 6)),
        rot: new THREE.Euler(R(-.9, .9), R(-.9, .9), R(-1.4, 1.4)),
      };
    });

    /* layout */
    let W = 1, H = 1, mob = false, fit = {y: 2.3, s: .82}, view = {w: 1, h: 1};
    const resize = () => {
      W = box.clientWidth; H = box.clientHeight; mob = !low && innerWidth < 860;
      renderer.setSize(W, H, false); camera.aspect = W / H;
      camera.position.z = low ? 7.5 : 15 / Math.min(1, mob ? camera.aspect * 1.5 : camera.aspect / 1.55); camera.updateProjectionMatrix();
      view.h = 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360); view.w = view.h * camera.aspect; // what the camera sees, in scene units
      // phones: when the copy leaves too little room above it, the board shrinks and centres between header and title
      fit = {y: 2.3, s: .82};
      const top = W * .2, free = A.offsetTop - 10 - top, tall = W * .47; // tall: the board's height on screen at .82
      if (mob && free < W * .6) fit = {
        y: (H / 2 - top - free / 2) * 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z / H,
        s: .82 * Math.min(1, Math.max(.45, free / tall)),
      };
    };
    const ro = new ResizeObserver(resize); ro.observe(box); ro.observe(A); resize();
    const ndc = new THREE.Vector2(9, 9), tgt = {x: 0, y: 0}, sm = {x: 0, y: 0}, vl = {x: 0, y: 0}, ray = new THREE.Raycaster();
    const move = (e: PointerEvent) => { if (touch) return; ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); tgt.x = ndc.x; tgt.y = ndc.y; };
    const leave = () => { ndc.set(9, 9); };
    addEventListener('pointermove', move); document.documentElement.addEventListener('pointerleave', leave);

    /* Mission and Vision lift out of the board and drop back in */
    const halves = [{at: 0, v: 0}, {at: 0, v: 0}], spin = new THREE.Quaternion(), spot = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
    let clock = 0, turnOf = 0, auto = -1;
    const liftHalves = (p: number, past: number, unit: number) => {
      // on an upright phone only one half is on the screen
      const free = [S.flip0 === 1 && (p < .5 || (p > .83 && !mob)), p > (mob ? .72 : .83)], on = hero.getBoundingClientRect().bottom > H * .6;
      const px = (ndc.x + 1) / 2 * innerWidth - W / 2, py = (1 - ndc.y) / 2 * innerHeight - box.getBoundingClientRect().top - H / 2;
      const under = !fine || !on ? -1 : [0, 1].findIndex(h => free[h]
        && Math.abs(px - (S.x + (h ? way : -way) * (HALF / 2 + S.gap) * S.s) * unit) < HALF * S.s * unit / 2 && Math.abs(py + S.y * unit) < ROWS * S.s * unit / 2);
      if (!M || !on || under >= 0 || !(free[0] || free[1])) { clock = 0; auto = -1; }
      else {
        clock += past;
        if (auto < 0 && clock >= EVERY) { auto = free[turnOf] ? turnOf : 1 - turnOf; turnOf = 1 - auto; clock = 0; }
        else if (auto >= 0 && clock >= OUT) auto = -1;
      }
      halves.forEach((q, h) => {
        const to = M && free[h] && (under === h || auto === h) ? 1 : 0;
        for (let left = past; left > 0; left -= .016) { const d = Math.min(left, .016); q.v += ((to - q.at) * 70 - q.v * 13) * d; q.at += q.v * d; }
        if (q.at < 0) { q.at = 0; q.v = 0; } // it lands on the board
        if (Math.abs(to - q.at) < .001 && Math.abs(q.v) < .01) { q.at = to; q.v = 0; }
      });
    };

    const S = {x: 0, y: 0, s: 1, fx: 0, fy: 0, glow: 0, calm: 0, gap: 0, flip0: 0, flip1: 0, tight: 0};
    const REST = {fx: -.42, fy: -.32 * way};
    /** scroll position (0..1) -> scene + copy */
    const drive = (p: number) => {
      const home = low ? {x: view.w * .315 * way, y: -view.h * .06, s: Math.min(view.w * .28 / COLS, view.h * .3)} : {x: mob ? 0 : 2.5 * way, y: mob ? fit.y : 0, s: mob ? fit.s : 1.25};
      Object.assign(S, home, REST, {glow: 0, calm: 0, gap: 0, flip0: 0, flip1: 0, tight: 0});
      const mid = ss(seg(p, .06, .28)), f0 = ss(seg(p, .26, .46)), f1 = ss(seg(p, .5, .7)), lock = Math.pow(seg(p, .72, .82), 2.5);
      const big = low ? Math.min(view.w * .92 / COLS, view.h * .84 / ROWS) : mob ? 2.45 : 2;
      S.s = mix(home.s, big, mid); S.x = mix(home.x, 0, mid); S.y = mix(home.y, 0, mid);
      if (mob) S.x = way * mix(mix(0, big * 1.02, mid), -big * 1.02, ss(seg(p, .5, .66)));
      S.fx = mix(REST.fx, 0, mid); S.fy = mix(REST.fy, 0, mid); S.calm = mid;
      S.gap = mid * (1 - lock) * (low || mob ? .12 : .2); S.flip0 = f0; S.flip1 = f1; S.tight = mid;
      S.glow = seg(p, .81, .83) * (1 - seg(p, .84, .92)) * .6;
      show(A, 1, seg(p, .05, .15)); show(Mi, seg(p, .37, .48), 0); show(V, seg(p, .66, .78), 0);
    };

    const scrollP = () => { const r = hero.getBoundingClientRect(); return c01(-r.top / Math.max(1, r.height - innerHeight)); };
    // t: seconds since the board started to fly in. Turned mid-story: no second entrance
    let t = scrollP() > .02 ? 9 : 0, last = performance.now(), p = -1, ready = false, still = '', odd = false;
    view3d.ready(scene, camera).then(() => { ready = true; });
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!ready || hero.getBoundingClientRect().bottom < 0) { last = now; return; }
      if (turning() && still) { last = now; return; }
      const past = Math.min((now - last) / 1000, .4), dt = Math.min(past, .05), target = scrollP(); last = now; // dt: small steps for the spring
      if (!turning()) t += past;
      p = p < 0 || reduce ? target : p + (target - p) * (1 - Math.exp(-past * 7));
      if (Math.abs(target - p) < 1e-4) p = target;
      drive(p);
      const unit = H / (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(16)));
      liftHalves(p, past, unit);
      for (const k of ['x', 'y'] as const) { vl[k] += ((tgt[k] - sm[k]) * 80 - vl[k] * 13) * dt; sm[k] += vl[k] * dt; }
      // draw only what changed; while the board just floats, every second frame is enough
      const state = [p, sm.x, sm.y, ndc.x, ndc.y, W, H, Math.min(t, 3), halves[0].at, halves[1].at].map(v => v.toFixed(4)).join(), same = state === still;
      const resting = pieces.every(q => q.hover < .004 || q.hover > .996);
      still = state; odd = !odd;
      if (same && resting && (S.calm > .999 || !M || odd)) return;
      if (!same) view3d.pace(now);
      const free = (1 - S.calm) * M, entry = M * Math.pow(1 - c01(t / 2.6), 3);
      tilt.position.set(S.x, S.y + Math.sin(t * .7) * .05 * free, 0); tilt.scale.setScalar(S.s);
      tilt.rotation.set(S.fx - sm.y * .12 * free, S.fy - .6 * entry * way + sm.x * .2 * free, 0); tilt.updateMatrixWorld(true);
      let hot = -1;
      if (fine && S.calm < .2) { ray.setFromCamera(ndc, camera); hot = (ray.intersectObjects(board.children, false)[0]?.object.userData.i as number) ?? -1; }
      pieces.forEach((q, i) => {
        q.hover += ((i === hot ? 1 : 0) - q.hover) * (1 - Math.exp(-past * 14));
        const intro = M * Math.pow(1 - c01((t - .1 - Math.pow(q.k, 1.4) * .32) / 1.5), 3);
        const m = q.m, f = q.half ? S.flip1 : S.flip0, th = f * Math.PI;
        m.position.copy(q.home);
        m.position.x += (q.half ? way : -way) * S.gap;
        m.position.z += q.hover * .32;
        m.position.addScaledVector(q.fly, intro);
        m.rotation.set(q.rot.x * intro * 2 - q.hover * .12, q.rot.y * intro * 2, q.rot.z * intro);
        if (f) { // a half turns as one: every piece swings around the board's middle line
          const y = m.position.y;
          m.position.y = y * Math.cos(th); m.position.z += y * Math.sin(th) + Math.sin(th) * .9; m.rotation.x += th;
        }
        const up = halves[q.half].at, dir = q.half ? way : -way;
        if (up) { // out of the board as one: towards the viewer, a little aside and tilted
          const cx = dir * (HALF / 2 + S.gap), a = -dir * LIFT.turn * up;
          m.position.sub(spot.set(cx, 0, 0)).applyAxisAngle(Z, a).add(spot);
          m.position.x += dir * LIFT.aside * up; m.position.z += LIFT.near * up;
          m.quaternion.premultiply(spin.setFromAxisAngle(Z, a));
        }
        m.scale.set(mix(.975, .988, S.tight), mix(.975, .988, S.tight), 1); // hairline gaps so every seam reads
        q.top.emissiveIntensity = S.glow * .25 + q.hover * .12; q.back.emissiveIntensity = S.glow * .2;
      });
      sideOf.forEach((x, h) => { const k = ss(seg(h ? S.flip1 : S.flip0, .5, 1)); x.color.lerpColors(bronze, tone[h], k); });
      // copy sits on the turned halves, so it stays sharp, selectable text
      [Mi!, V!].forEach((el, h) => {
        const up = halves[h].at, dir = h ? way : -way, near = camera.position.z / (camera.position.z - LIFT.near * up * S.s);
        const cx = (S.x + dir * (HALF / 2 + S.gap + LIFT.aside * up) * S.s) * near, cy = S.y * near, wide = HALF * S.s * unit, high = ROWS * S.s * unit;
        el.style.setProperty('--u', S.s * unit + 'px'); el.style.width = wide + 'px'; el.style.height = high + 'px';
        el.style.transform = `translate(${W / 2 + cx * unit - wide / 2}px,${H / 2 - cy * unit - high / 2}px) rotate(${dir * LIFT.turn * up}rad) scale(${near})`;
      });
      renderer.render(scene, camera);
      if (A && t < 2.4 && p < .02) show(A, M ? c01((t - .5) / 1.3) : 1, 0);
    };
    // Mission with its text in, then Vision with the two halves locked
    const noScenes = scenes(hero, () => [{y: placeOf(hero, .49), t: 2}, {y: placeOf(hero, .95), t: 2}]);
    raf = requestAnimationFrame(frame);
    return () => {
      dead = true; noScenes(); cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave);
      pieces.forEach(q => { q.m.geometry.dispose(); q.top.dispose(); q.back.dispose(); }); sideOf.forEach(x => x.dispose());
      tex.dispose(); view3d.dispose();
    };
  }, [low, copy, ar, way]);

  const step = (k: string, H: 'h1' | 'h2', [title, body]: [string, string]) => (
    <div className={`hz-step s-${k}`}>
      <H className="hz-h"><span className="hz-line"><span>{H === 'h1' ? title : <span className="hz-serif">{title}</span>}</span></span></H>
      <p className="hz-sub">{body}</p>
    </div>
  );
  return (
    <section ref={root} id="about" className="hz" style={{height: `${(SCREENS + 1) * 100}svh`}} aria-label={copy.section}>
      <div className="hz-stage" ref={stage}>
        <canvas key={low ? 'low' : 'full'} className="hz-gl" ref={canvasRef} aria-hidden="true" />
        {step('about', 'h1', copy.about)}
        {step('mission', 'h2', copy.mission)}
        {step('vision', 'h2', copy.vision)}
      </div>
    </section>
  );
}
