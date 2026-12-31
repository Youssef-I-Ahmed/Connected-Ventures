'use client';
import {useEffect, useRef} from 'react';
import type {CSSProperties} from 'react';
import * as THREE from 'three';
import {Alexandria} from 'next/font/google';
import type {Copy} from './copy';
import {COMPANY_SITES} from './company-sites';
import {LANDSCAPE} from './landscape';
import {useLang} from './lang';
import {placeOf, scenes} from './one-scroll';
import {STANDARD, iphoneLight} from './standard';
import {createStage, turning} from './stage3d';
import './subsidiaries-tower.css';

/*
  Subsidiaries page: the eight companies are thick 3D puzzle pieces in a stack.
  Scroll lifts them off one at a time, then they all come back and lock into one wall.
  Names and lines are the Figma text (lines: copy.ts); logos are public/assets/companies; colours are the
  ones the footer uses. Each company has a Visit button to its own site.
  Without WebGL or with reduced motion it is a plain list.
*/
const display = Alexandria({subsets: ['latin'], weight: '800', variable: '--font-tower', display: 'swap'});

type Company = {name: keyof Copy['subsidiaries']['lines']; color: string; ink: string};
const WHITE = '#ffffff';
const COMPANIES: Company[] = [
  {name: 'Capital', color: '#173f35', ink: WHITE},
  {name: 'Conversions', color: '#491017', ink: WHITE},
  {name: 'Identity', color: '#c08f22', ink: '#2a1a08'}, // white is unreadable on the gold
  {name: 'Flow', color: '#505a60', ink: WHITE},
  {name: 'Potential', color: '#4c3c70', ink: WHITE},
  {name: 'Systems', color: '#151e89', ink: WHITE},
  {name: 'Knowledge', color: '#034545', ink: WHITE},
  {name: 'Ventures', color: '#33201a', ink: WHITE},
];
const N = COMPANIES.length;
const logoOf = (c: Company) => `/assets/companies/${c.name.toLowerCase()}.svg`;

const STEP = 62;   // scroll per company, vh
const WALL = 150;  // extra scroll for the wall at the end, vh
const TAB = .25;   // knob size, share of a piece
const REACH = TAB * 1.14; // how far a knob sticks out
const FACE = 1.4;  // the printed square is a little larger than the piece, so it covers the knobs

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const soft = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
/** k with a rest on every whole step, so each company holds still for a moment */
const rest = (k: number, move = .75) => { const i = Math.floor(k); return i + soft((k - i - (1 - move) / 2) / move); };

type Cell = {i: number; j: number; l: number; r: number; t: number; b: number}; // 1 knob, -1 socket, 0 flat
/** mirrored: the first company is in the right column, for Arabic */
function grid(cols: number, rows: number, mirrored: boolean) {
  const out: Cell[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const h = j % 2 ? -1 : 1, v = i % 2 ? -1 : 1;
    out.push({i, j, l: i ? -h : 0, r: i < cols - 1 ? h : 0, t: j ? -v : 0, b: j < rows - 1 ? v : 0});
  }
  return mirrored ? out.map(c => ({...c, i: cols - 1 - c.i, l: c.r, r: c.l})) : out;
}

/** One side of a unit piece, with the round knob of the logo. */
function side(pts: THREE.Vector2[], x0: number, y0: number, ux: number, uy: number, nx: number, ny: number, s: number) {
  const P = (a: number, o: number) => pts.push(new THREE.Vector2(x0 + ux * a + nx * o, y0 + uy * a + ny * o));
  P(0, 0);
  if (!s) return;
  const R = TAB * .5, n = TAB * .3, y = TAB * .24, c = y + Math.sqrt(R * R - n * n);
  const from = Math.atan2(y - c, -n) + Math.PI * 2, to = Math.atan2(y - c, n);
  // the neck curves from the flat side into the knob
  const neck = (t: number, dir: number) => P(.5 + dir * n * ((1 - t) ** 2 * 1.7 + 2 * t * (1 - t) * .75 + t * t), t * t * y * s);
  for (let i = 0; i < 8; i++) neck(i / 8, -1);
  for (let i = 0; i <= 28; i++) { const a = mix(from, to, i / 28); P(.5 + Math.cos(a) * R, (c + Math.sin(a) * R) * s); }
  for (let i = 7; i >= 0; i--) neck(i / 8, 1);
}
function pieceShape(e: Cell) {
  const p: THREE.Vector2[] = [];
  side(p, -.5, -.5, 1, 0, 0, -1, e.b); side(p, .5, -.5, 0, 1, 1, 0, e.r);
  side(p, .5, .5, -1, 0, 0, 1, e.t); side(p, -.5, .5, 0, -1, -1, 0, e.l);
  return new THREE.Shape(p);
}

/** The print on a piece: logo, name on one line, and what the company does. */
async function printFace(co: Company, line: string, e: Cell, nameFont: string, textFont: string) {
  const S = iphoneLight() ? 768 : 1024, u = S / FACE, canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const x = canvas.getContext('2d') as CanvasRenderingContext2D & {letterSpacing: string};
  x.fillStyle = co.color; x.fillRect(0, 0, S, S);
  const cut = (s: number) => (s < 0 ? REACH : 0); // keep clear of the sockets
  const room = (1 - cut(e.l) - cut(e.r) - .1) * u;
  const mx = S / 2 + (cut(e.l) - cut(e.r)) / 2 * u, my = S / 2 + (cut(e.t) - cut(e.b)) / 2 * u;
  const img = new Image(); img.src = logoOf(co); await img.decode();
  const w = u * .4, h = w * img.naturalHeight / img.naturalWidth;
  x.drawImage(img, mx - w / 2, my - h - u * .045, w, h);
  x.fillStyle = co.ink; x.textAlign = 'center';
  let fs = u * .075; const name = `Connected ${co.name}`.toUpperCase();
  const setName = () => { x.font = `800 ${fs}px ${nameFont}`; x.letterSpacing = `${-fs * .03}px`; };
  setName(); fs *= Math.min(1, room / x.measureText(name).width); setName();
  x.fillText(name, mx, my + u * .055);
  x.font = `700 ${u * .034}px ${textFont}`; x.letterSpacing = '1px';
  if (x.direction === 'rtl') x.letterSpacing = '0px';
  const lines = [''];
  for (const word of line.toUpperCase().split(' ')) {
    const next = `${lines[lines.length - 1]} ${word}`.trim();
    if (x.measureText(next).width > room) lines.push(word); else lines[lines.length - 1] = next;
  }
  lines.forEach((t, i) => x.fillText(t, mx, my + u * (.12 + i * .047)));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.repeat.set(1 / FACE, 1 / FACE); tex.offset.set(.5, .5);
  return tex;
}

export function SubsidiariesTower() {
  const root = useRef<HTMLElement>(null), {t: {subsidiaries: {title, lines, visit}}, ar, dir} = useLang();

  useEffect(() => {
    const sec = root.current!, canvas = sec.querySelector('canvas')!;
    const items = Array.from(sec.querySelectorAll<HTMLElement>('.tw-co'));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { sec.classList.add('is-flat'); return; }
    const key = new THREE.DirectionalLight('#fff6ec', 1.75);
    let view3d: ReturnType<typeof createStage>;
    try { view3d = createStage(canvas, {light: key}); }
    catch { sec.classList.add('is-flat'); return; }
    const renderer = view3d.gl;

    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
    camera.position.z = 10;
    scene.add(new THREE.HemisphereLight('#ffffff', '#d8c8bb', 1.75));
    key.position.set(-3, 6, 7);
    Object.assign(key.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6});
    key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 2.2; scene.add(key);

    const landscape = matchMedia(LANDSCAPE), isPhone = () => innerWidth <= 760 && !landscape.matches;
    let phone = isPhone(), cells: Cell[] = [], meshes: THREE.Mesh[] = [], build = 0;
    let dead = false, raf = 0, cur = -1, words = 0; // words: where the text ends on a phone, share of the screen
    const mouse = {x: 0, y: 0}, tilt = {x: 0, y: 0};
    const E = new THREE.Euler(), focus = new THREE.Quaternion(), wall = new THREE.Quaternion(), q = new THREE.Quaternion();
    const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.06, 0, .62 * dir));

    const clear = () => {
      for (const m of meshes) {
        scene.remove(m); m.geometry.dispose();
        for (const mat of m.material as THREE.MeshLambertMaterial[]) { mat.map?.dispose(); mat.dispose(); }
      }
      meshes = [];
    };
    const make = async () => { // the wall is 4x2 on wide screens and 2x4 on phones, so the knobs differ
      const id = ++build; phone = isPhone();
      const next = grid(phone ? 2 : 4, phone ? 4 : 2, ar);
      const nameFont = getComputedStyle(sec.querySelector('.tw-name')!).fontFamily, textFont = getComputedStyle(document.body).fontFamily;
      // only the first family: next/font's fallback is a local Arial, and phones without it would reject the load
      const load = (weight: number, list: string, text?: string) => document.fonts.load(`${weight} 40px ${list.split(',')[0]}`, text).catch(() => []);
      await Promise.all([load(800, nameFont), load(700, textFont, ar ? Object.values(lines).join() : undefined)]);
      const faces = await Promise.all(COMPANIES.map((c, i) => printFace(c, lines[c.name], next[i], nameFont, textFont)));
      if (dead || id !== build) { faces.forEach(f => f.dispose()); return; }
      clear(); cells = next;
      meshes = COMPANIES.map((c, i) => {
        const geo = new THREE.ExtrudeGeometry(pieceShape(cells[i]), {depth: .13, bevelEnabled: true, bevelThickness: .014, bevelSize: .012, bevelOffset: -.016, bevelSegments: 3});
        geo.translate(0, 0, -.07);
        const mesh = new THREE.Mesh(geo, [
          new THREE.MeshLambertMaterial({map: faces[i]}),
          new THREE.MeshLambertMaterial({color: new THREE.Color(c.color).lerp(new THREE.Color('#ffffff'), .16)}),
        ]);
        mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
        return mesh;
      });
      await view3d.ready(scene, camera);
      if (dead || id !== build) return;
      sec.classList.add('is-ready'); resize();
    };

    const draw = (p: number) => {
      const last = N - 1, k0 = p * (last + 2.1), k = rest(Math.min(k0, last));
      const join = clamp((k0 - last - .35) / 1.35), active = Math.round(k);
      items.forEach((el, i) => el.classList.toggle('is-on', i === active && join < .12));
      if (!meshes.length || !sec.classList.contains('is-ready')) return;
      const vh = 20 * Math.tan(camera.fov * Math.PI / 360), vw = vh * camera.aspect;
      const big = phone ? Math.min(vw * .5, vh * .24) : Math.min(vh * .4, vw * .25), low = big * .8;   // piece size: lifted, in the stack
      const fx = phone ? 0 : vw * .21 * dir, fy = phone ? vh * (.48 - words) - big * .86 : vh * .05; // where the lifted piece floats: on a phone its top knob stays under the words
      const aside = phone && STANDARD.sideExit;
      const side = landscape.matches; // a phone held sideways: the wall locks beside the title, not under it
      const cell = phone ? Math.min(vw * .46, vh * .175) : side ? Math.min(vw * .145, vh * .4) : Math.min(vw * .215, vh * .3); // piece size in the wall
      const cols = phone ? 2 : 4, rows = phone ? 4 : 2;
      E.set(-.1 + tilt.y * .12, -.3 * dir + tilt.x * .18, .04 * dir); focus.setFromEuler(E);
      E.set(tilt.y * .05, tilt.x * .07, 0); wall.setFromEuler(E);
      meshes.forEach((m, i) => {
        const d = i - k, u = soft(join * 1.7 - (last - i) * .1), t = soft(Math.abs(d));
        let x = fx, y: number, z: number, s: number;
        if (d >= 0) { y = mix(fy, fy - big * .74, t) - Math.max(0, d - 1) * big * .17; z = mix(.9, 0, t); s = mix(big, low, t); q.slerpQuaternions(focus, lying, t); }
        else if (aside) { x = mix(fx, -(vw * .5 + big * 1.3) * dir, t); y = fy; z = mix(.9, 1.2, t); s = big; q.slerpQuaternions(focus, lying, t * .4); }
        else { y = mix(fy, vh * .5 + big * 1.1, t); z = mix(.9, 1.6, t); s = big; q.slerpQuaternions(focus, lying, t * .8); }
        const c = cells[i], wx = (c.i - (cols - 1) / 2) * cell + (side ? vw * .185 * dir : 0), wy = ((rows - 1) / 2 - c.j) * cell - (side ? 0 : vh * .055);
        m.position.set(mix(x, wx, u), mix(y, wy, u), mix(z, 0, u) + Math.sin(u * Math.PI) * .9);
        m.quaternion.copy(q).slerp(wall, u); m.scale.setScalar(mix(s, cell, u));
      });
      renderer.render(scene, camera);
    };

    const target = () => { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
    let drawn = false;
    const loop = (now: number) => {
      raf = 0; if (dead) return;
      if (turning() && drawn) { kick(); return; }
      const box = sec.getBoundingClientRect();
      if (box.bottom < 0 && cur === 1) return; // under the footer
      drawn = meshes.length > 0; const share = view3d.pace(now);
      const to = target(); cur = cur < 0 ? to : cur + (to - cur) * share; if (Math.abs(to - cur) < 2e-4) cur = to;
      tilt.x += (mouse.x - tilt.x) * .08; tilt.y += (mouse.y - tilt.y) * .08;
      draw(cur);
      if (cur !== to || Math.abs(mouse.x - tilt.x) + Math.abs(mouse.y - tilt.y) > .004) kick();
    };
    const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(loop); };
    const resize = () => {
      if (isPhone() !== phone) { make(); return; }
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false); words = (sec.querySelector<HTMLElement>('.tw-list')!.offsetTop + Math.max(...items.map(el => el.offsetHeight))) / h; camera.aspect = w / h; camera.updateProjectionMatrix(); kick();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || sec.getBoundingClientRect().bottom < 0) return;
      mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; kick();
    };

    make().catch(() => { if (!dead) sec.classList.add('is-flat'); });
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    addEventListener('scroll', kick, {passive: true}); addEventListener('pointermove', move, {passive: true}); kick();
    // a stop for each company, then the wall
    const noScenes = scenes(sec, () => sec.classList.contains('is-flat') ? [] : [...COMPANIES.map((_, i) => ({y: placeOf(sec, i / (N + 1.1)), t: 1})), {y: placeOf(sec, 1), t: 1.5}]);
    return () => {
      noScenes(); dead = true; cancelAnimationFrame(raf); ro.disconnect(); clear();
      removeEventListener('scroll', kick); removeEventListener('pointermove', move); view3d.dispose();
    };
  }, [lines, ar, dir]);

  return (
    <section ref={root} className={`tw ${display.variable}`} style={{'--tw-length': `${N * STEP + WALL}vh`} as CSSProperties}>
      <div className="tw-stick">
        <h1>{title}</h1>
        <canvas aria-hidden="true" />
        <ul className="tw-list">
          {COMPANIES.map((c, i) => (
            <li key={c.name} className={`tw-co${i ? '' : ' is-on'}`} style={{'--c': c.color, '--ink': c.ink} as CSSProperties}>
              <span className="tw-chip"><img src={logoOf(c)} alt="" loading="lazy" /></span>
              <h2 className="tw-name" lang="en" dir="ltr">Connected {c.name}</h2>
              <p className="tw-line">{lines[c.name]}</p>
              {COMPANY_SITES[c.name] && <a className="tw-visit" href={COMPANY_SITES[c.name]} target="_blank" rel="noopener noreferrer" aria-label={`${visit}: Connected ${c.name}`}>{visit}</a>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
