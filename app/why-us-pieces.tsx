'use client';
import {useEffect, useRef} from 'react';
import type {ReactNode} from 'react';
import * as THREE from 'three';
import {useLang} from './lang';
import {placeOf, scenes} from './one-scroll';
import {createStage, turning} from './stage3d';
import {iphoneLight} from './standard';
import './why-us-pieces.css';

/*
  Why Us page: twelve 3D puzzle pieces act out every reason, then every framework step.
  Each section pins and the pieces travel from one arrangement (Act) to the next with the scroll.
  Same knob, material and light as subsidiaries-tower.tsx. Reduced motion shows the last
  arrangement beside the full list; without WebGL it is only the list.
*/
type Item = string[]; // [title, body]
type Vec3 = [number, number, number];
type Cell = [col: number, row: number];
/** x, y: cell centre measured from the middle of the arrangement; u: 1 when it starts, 0 when it is locked */
type Move = (i: number, x: number, y: number, u: number, row: number) => Vec3;
type Act = {
  cells: Cell[];
  size: number;
  color: (i: number, col: number, row: number) => string;
  slide?: Move;  // [x, y, turn in degrees] on the board
  lift?: Move;   // [towards the viewer, tip, swing]
  stand: Vec3;   // how the whole board stands: [tip, swing, turn]
  next?: boolean; // show the outline of the column that comes next
};

const DARK = '#33201a', COCOA = '#584842', STONE = '#71645f', SAND = '#bcaa9c', LINEN = '#cbbcae', PAPER = '#ebe6e1', COPPER = '#a06a47';
const COUNT = 12, TAB = .25, DEPTH = .28;
const BOX = {w: 720, h: 520, unit: 100}; // the slot beside the text, and one piece inside it

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 3.1) * 4375.85; return x - Math.floor(x); }; // same "random" on every visit
const grid = (cols: number, rows: number) => Array.from({length: cols * rows}, (_, i): Cell => [i % cols, Math.floor(i / cols)]);
const bars = (heights: number[]) => { const top = Math.max(...heights); return heights.flatMap((n, x) => Array.from({length: n}, (_, k): Cell => [x, top - 1 - k])); };

const REASONS: Act[] = [
  { // loose elements turn out to depend on each other
    cells: grid(4, 3), size: 1.3, stand: [-.16, -.42, .03],
    color: i => [DARK, STONE, LINEN, COPPER, COCOA, LINEN, DARK, STONE, LINEN, COPPER, STONE, COCOA][i],
    slide: (i, x, y, u) => [x * u * .26, y * u * .26, 0],
    lift: (i, x, y, u) => [(rnd(i + 3) - .35) * u * 2, (rnd(i + 7) - .5) * u * .9, (rnd(i + 13) - .5) * u * 1.1],
  },
  { // two halves swing shut
    cells: grid(4, 3), size: 1.3, stand: [-.2, -.3, .02],
    color: (i, col) => col < 2 ? DARK : COPPER,
    slide: (i, x, y, u) => { const c = Math.sign(x); return [c * u * .5 + (x - c) * (Math.cos(u * .75) - 1), 0, 0]; },
    lift: (i, x, y, u) => { const c = Math.sign(x), a = -c * u * .75; return [u * .3 - (x - c) * Math.sin(a), 0, a]; },
  },
  { // the one right piece finds its gap
    cells: grid(4, 3), size: 1.25, stand: [-.22, -.5, .03],
    color: i => i === 5 ? COPPER : LINEN,
    slide: (i, x, y, u) => i === 5 ? [-u * .25, -u * .2, u * -24] : [0, 0, 0],
    lift: (i, x, y, u) => i === 5 ? [u * 2.3, u * .35, u * -.5] : [0, 0, 0],
  },
  { // three rows slide into order
    cells: grid(4, 3), size: 1.3, stand: [-.3, -.38, .02],
    color: (i, col, row) => [LINEN, STONE, DARK][row],
    slide: (i, x, y, u) => [(y ? .45 : -.45) * u, y * u * .22, 0],
    lift: (i, x, y, u) => [(1 - y) * u * .75, 0, 0],
  },
  { // a wide base carries the rest
    cells: [[2, 0], [3, 0], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2]], size: 1.08, stand: [.14, -.42, 0],
    color: (i, col, row) => [COPPER, STONE, DARK][row],
    slide: (i, x, y, u) => [0, (y - 1) * u * .5, 0],
    lift: (i, x, y, u) => [(1 - y) * u * .5, (y - 1) * u * .35, 0],
  },
];

const STEPS: Act[] = [
  { // everything on the table
    cells: grid(4, 3), size: 1.1, stand: [-.1, -.25, 0],
    color: i => i === 6 ? COPPER : i % 3 ? STONE : SAND,
    slide: (i, x, y, u) => [x * .4 + (rnd(i) - .5) * .35, y * .4 + (rnd(i + 20) - .5) * .3, (rnd(i + 40) - .5) * (60 + u * 60)],
    lift: (i, x, y, u) => [(rnd(i + 5) - .5) * 2.2, (rnd(i + 9) - .5) * (1.5 + u), (rnd(i + 17) - .5) * (1.7 + u)],
  },
  { // a road on the ground
    cells: [[0, 2], [1, 2], [1, 1], [2, 1], [3, 1], [3, 2], [4, 2], [5, 2], [5, 1], [5, 0], [6, 0], [7, 0]], size: .92, stand: [-.92, 0, .2],
    color: i => i === 11 ? COPPER : SAND,
    lift: (i, x, y, u) => [u * (.4 + i * .22), 0, 0],
  },
  { // the slab
    cells: grid(6, 2), size: 1.1, stand: [-.95, 0, .34],
    color: (i, col, row) => row ? PAPER : SAND,
    lift: (i, x, y, u) => [u * (.5 + rnd(i) * 1.6), u * (rnd(i + 2) - .5) * .3, 0],
  },
  { // the building stands up
    cells: bars([2, 4, 3, 3]), size: 1.24, stand: [.12, -.5, 0],
    color: (i, col) => [PAPER, COPPER, SAND, STONE][col],
    slide: (i, x, y, u, row) => [0, (row - 3) * u * .28, 0],
    lift: (i, x, y, u, row) => [(3 - row) * u * .3, (row - 3) * u * .25, 0],
  },
  { // it grows, and the next column is already marked
    cells: bars([1, 2, 4, 5]), size: 1.02, stand: [.1, -.46, 0], next: true,
    color: (i, col) => [STONE, SAND, PAPER, COPPER][col],
    slide: (i, x, y, u, row) => [0, (row - 4) * u * .2, 0],
  },
];

type Pose = {x: number; y: number; z: number; tip: number; swing: number; turn: number; size: number; edges: number[]; color: string};
type Built = Act & {mid: Cell; edges: number[][]};

/** Neighbours interlock, free sides stay flat. Edges are [top, right, bottom, left], 1 knob, -1 socket, 0 flat. */
function build(act: Act): Built {
  const taken = new Set(act.cells.map(String)), has = (c: number, r: number) => taken.has(`${c},${r}`);
  const sign = (c: number, r: number, k: number) => (c * 3 + r * 5 + k * 2 + (c * r & 1)) & 1 ? 1 : -1;
  const cols = act.cells.map(c => c[0]), rows = act.cells.map(c => c[1]);
  return {
    ...act,
    mid: [(Math.min(...cols) + Math.max(...cols)) / 2, (Math.min(...rows) + Math.max(...rows)) / 2],
    edges: act.cells.map(([c, r]) => [has(c, r - 1) ? -sign(c, r - 1, 1) : 0, has(c + 1, r) ? sign(c, r, 0) : 0, has(c, r + 1) ? sign(c, r, 1) : 0, has(c - 1, r) ? -sign(c - 1, r, 0) : 0]),
  };
}
/** dir -1 (Arabic) is the same arrangement in a mirror, so roads and bars run from right to left */
function pose(act: Built, i: number, u: number, dir: number): Pose {
  const [col, row] = act.cells[i], x = col - act.mid[0], y = row - act.mid[1], s = act.size;
  const [dx, dy, turn] = act.slide?.(i, x, y, u, row) ?? [0, 0, 0], [z, tip, swing] = act.lift?.(i, x, y, u, row) ?? [0, 0, 0];
  const [t, r, b, l] = act.edges[i];
  return {x: (x + dx) * s * dir, y: -(y + dy) * s, z: z * s, tip, swing: swing * dir, turn: -turn * dir * Math.PI / 180, size: s, edges: dir < 0 ? [t, l, b, r] : [t, r, b, l], color: act.color(i, col, row)};
}

/** One side of a unit piece. The knob grows out of the middle of the side as |s| goes from 0 to 1. */
function side(pts: THREE.Vector2[], x0: number, y0: number, ux: number, uy: number, nx: number, ny: number, s: number) {
  const P = (a: number, o: number) => pts.push(new THREE.Vector2(x0 + ux * a + nx * o, y0 + uy * a + ny * o));
  P(0, 0);
  if (!s) return;
  const t = TAB * Math.abs(s), out = Math.sign(s), R = t * .5, n = t * .3, y = t * .24, c = y + Math.sqrt(R * R - n * n);
  const from = Math.atan2(y - c, -n) + Math.PI * 2, to = Math.atan2(y - c, n);
  const neck = (k: number, dir: number) => P(.5 + dir * n * ((1 - k) ** 2 * 1.7 + 2 * k * (1 - k) * .75 + k * k), k * k * y * out);
  for (let i = 0; i < 6; i++) neck(i / 6, -1);
  for (let i = 0; i <= 20; i++) { const a = mix(from, to, i / 20); P(.5 + Math.cos(a) * R, (c + Math.sin(a) * R) * out); }
  for (let i = 5; i >= 0; i--) neck(i / 6, 1);
}
/** Piece geometries by their edges. Knobs change size in 10 steps, so most frames reuse one that exists. */
function geometryCache(most = 220) {
  const made = new Map<string, THREE.ExtrudeGeometry>();
  const step = (v: number) => { const k = Math.round(Math.abs(v) * 10) / 10; return k < .3 ? 0 : Math.sign(v) * k; };
  return {
    has: (edges: number[]) => made.has(edges.map(step).join()),
    get(edges: number[]) {
      const [t, r, b, l] = edges.map(step), id = [t, r, b, l].join();
      let geo = made.get(id);
      if (geo) made.delete(id); // put back below as the most recently used
      else {
        const p: THREE.Vector2[] = [];
        side(p, -.5, -.5, 1, 0, 0, -1, b); side(p, .5, -.5, 0, 1, 1, 0, r); side(p, .5, .5, -1, 0, 0, 1, t); side(p, -.5, .5, 0, -1, -1, 0, l);
        geo = new THREE.ExtrudeGeometry(new THREE.Shape(p), {depth: DEPTH, bevelEnabled: true, bevelThickness: .014, bevelSize: .012, bevelOffset: -.016, bevelSegments: 2});
        geo.translate(0, 0, -DEPTH / 2);
      }
      made.set(id, geo);
      if (made.size > most) { const [old, g] = made.entries().next().value!; made.delete(old); g.dispose(); }
      return geo;
    },
    dispose() { made.forEach(g => g.dispose()); made.clear(); },
  };
}

function Stage({acts, items, className, children}: {acts: Act[]; items: Item[]; className: string; children: ReactNode}) {
  const root = useRef<HTMLElement>(null), {dir} = useLang();

  useEffect(() => {
    const sec = root.current!, stick = sec.querySelector<HTMLElement>('.wp-stick')!, slot = sec.querySelector<HTMLElement>('.wp-slot')!;
    const canvas = sec.querySelector('canvas')!, list = Array.from(sec.querySelectorAll<HTMLElement>('.wp-list li'));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const key = new THREE.DirectionalLight('#fff6ec', 1.75);
    let view3d: ReturnType<typeof createStage>;
    try { view3d = createStage(canvas, {light: key}); }
    catch { sec.classList.add('is-flat'); return; }
    const gl = view3d.gl;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
    camera.position.z = 10;
    scene.add(new THREE.HemisphereLight('#ffffff', '#d8c8bb', 1.75));
    key.position.set(-3, 6, 7);
    Object.assign(key.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6});
    key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 2.2; scene.add(key);

    const board = new THREE.Group(), light = iphoneLight(), shapes = geometryCache(light ? 480 : 220), built = acts.map(build), n = built.length;
    scene.add(board);
    const pieces = Array.from({length: COUNT}, () => {
      const face = new THREE.MeshLambertMaterial(), rim = new THREE.MeshLambertMaterial();
      const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material[]>(new THREE.BufferGeometry(), [face, rim]);
      mesh.castShadow = mesh.receiveShadow = true; mesh.rotation.order = 'ZYX'; board.add(mesh);
      return {mesh, face, rim};
    });
    // the column that comes next, as an outline
    const slab = new THREE.BoxGeometry(1, 5, DEPTH), rims = new THREE.EdgesGeometry(slab), ghost = new THREE.Group();
    const haze = new THREE.MeshBasicMaterial({color: '#cf9672', transparent: true, depthWrite: false}), line = new THREE.LineBasicMaterial({color: '#cf9672', transparent: true});
    ghost.add(new THREE.Mesh(slab, haze), new THREE.LineSegments(rims, line)); board.add(ghost);

    const white = new THREE.Color('#ffffff'), to = new THREE.Color(), mouse = {x: 0, y: 0}, tilt = {x: 0, y: 0};
    let cur = calm ? 1 : -1, shown = -1, raf = 0, ready = false, gone = false, drawn = false;

    const draw = (p: number) => {
      const q = Math.min(p * n, n - 1e-4), i = Math.floor(q), f = q - i, end = i === n - 1;
      const a = built[i], b = built[end ? i : i + 1];
      const lock = ease(part(f, i ? 0 : .02, end ? .8 : .42)), go = end ? 0 : part(f, .58, 1), active = go > .5 ? i + 1 : i;
      if (active !== shown) { shown = active; list.forEach((el, k) => { el.classList.toggle('is-on', k === active); el.classList.toggle('is-past', k < active); }); }
      const g = ease(go), stand = (k: number) => mix(a.stand[k], b.stand[k], g);
      board.rotation.set(stand(0) + tilt.y * .12, stand(1) * dir + tilt.x * .2, stand(2) * dir);
      pieces.forEach(({mesh, face, rim}, k) => {
        const A = pose(a, k, 1 - lock, dir), B = pose(b, k, 1, dir), t = ease(part(go, k / COUNT * .35, k / COUNT * .35 + .65)), fly = Math.sin(t * Math.PI);
        mesh.position.set(mix(A.x, B.x, t), mix(A.y, B.y, t), mix(A.z, B.z, t) + fly * (.7 + rnd(k) * .8));
        mesh.rotation.set(mix(A.tip, B.tip, t) + fly * (rnd(k + 31) - .5) * 1.5, mix(A.swing, B.swing, t) + fly * (rnd(k + 51) - .5) * 1.5, mix(A.turn, B.turn, t));
        mesh.scale.setScalar(mix(A.size, B.size, t));
        mesh.geometry = shapes.get(A.edges.map((e, d) => mix(e, B.edges[d], t)));
        face.color.set(A.color).lerp(to.set(B.color), part(t, .25, .75)); rim.color.copy(face.color).lerp(white, .16);
      });
      const hint = a.next ? part(lock, .45, 1) : 0;
      ghost.visible = hint > 0;
      if (hint) {
        const cols = Math.max(...a.cells.map(c => c[0]));
        haze.opacity = hint * .14; line.opacity = hint * .8;
        ghost.scale.setScalar(a.size); ghost.position.set((cols + 1 - a.mid[0]) * a.size * dir, (a.mid[1] - 2) * a.size, 0);
      }
      if (ready) { gl.render(scene, camera); drawn = true; }
    };

    // iPhones: while an arrangement rests, the pieces of the moves to its neighbours are made ready one by one, so none is built during a move
    let warming = 0;
    const warm = () => {
      clearTimeout(warming); if (!light || !ready) return;
      const i = Math.min(n - 1, Math.floor(Math.max(0, cur) * n)), todo: number[][] = [];
      for (const j of [i, i - 1]) if (built[j] && built[j + 1]) pieces.forEach((_, k) => {
        const A = pose(built[j], k, 0, dir).edges, B = pose(built[j + 1], k, 1, dir).edges;
        for (let s = 0; s <= 20; s++) { const e = A.map((v, d) => mix(v, B[d], s / 20)); if (!shapes.has(e)) todo.push(e); }
      });
      const next = () => { const e = todo.pop(); if (!e || gone) return; if (!shapes.has(e)) shapes.get(e); warming = window.setTimeout(next); };
      warming = window.setTimeout(next, 200);
    };

    const target = () => { const r = sec.getBoundingClientRect(); return calm ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight)); };
    const near = () => { const r = sec.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    const loop = (now: number) => {
      raf = 0;
      if (turning() && drawn) { kick(); return; }
      const share = view3d.pace(now);
      const at = target(); cur = cur < 0 ? at : cur + (at - cur) * share; if (Math.abs(at - cur) < 4e-4) cur = at;
      tilt.x += (mouse.x - tilt.x) * .08; tilt.y += (mouse.y - tilt.y) * .08;
      draw(cur);
      if (cur !== at || Math.abs(mouse.x - tilt.x) + Math.abs(mouse.y - tilt.y) > .004) { clearTimeout(warming); kick(); } else warm();
    };
    const kick = () => { if (!raf && near()) raf = requestAnimationFrame(loop); };
    const resize = () => {
      const w = stick.clientWidth, h = stick.clientHeight;
      if (!w || !h) return;
      const out = stick.getBoundingClientRect(), box = slot.getBoundingClientRect(), px = 20 * Math.tan(camera.fov * Math.PI / 360) / h;
      gl.setSize(w, h, false); camera.aspect = w / h;
      // look straight at the board, then shift the picture into the slot beside the text
      camera.setViewOffset(w, h, out.left + w / 2 - box.left - box.width / 2, out.top + h / 2 - box.top - box.height / 2, w, h);
      camera.updateProjectionMatrix();
      board.scale.setScalar(Math.min(box.width / BOX.w, box.height / BOX.h) * BOX.unit * px);
      draw(Math.max(0, cur)); kick();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || calm) return;
      mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; kick();
    };
    const ro = new ResizeObserver(resize); ro.observe(slot); ro.observe(stick);
    view3d.ready(scene, camera).then(() => { if (!gone) { ready = true; draw(Math.max(0, cur)); kick(); } });
    addEventListener('scroll', kick, {passive: true}); addEventListener('pointermove', move, {passive: true});
    // one stop for each arrangement, while it is locked
    const noScenes = scenes(sec, () => calm ? [] : built.map((_, i) => ({y: placeOf(sec, i === n - 1 ? 1 : (i + .5) / n), t: 1.4})));
    return () => {
      noScenes(); gone = true; clearTimeout(warming); cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('scroll', kick); removeEventListener('pointermove', move);
      shapes.dispose(); pieces.forEach(({face, rim}) => { face.dispose(); rim.dispose(); });
      [slab, rims, haze, line].forEach(x => x.dispose()); view3d.dispose();
    };
  }, [acts, dir]);

  return (
    <section ref={root} className={`wp ${className}`}>
      <div className="wp-stick">
        <canvas aria-hidden="true" />
        <div className="wp-cols">
          <div className="wp-text">
            {children}
            <ol className="wp-list">
              {items.map(([title, body], i) => (
                <li key={title} className={i ? undefined : 'is-on'}>
                  <span className="wp-num">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="wp-slot" />
        </div>
      </div>
    </section>
  );
}

export function WhyUsPieces() {
  const {t: {why}} = useLang();
  return (
    <>
      <Stage acts={REASONS} items={why.reasons} className="wp-why"><h1>{why.title}</h1></Stage>
      <Stage acts={STEPS} items={why.steps} className="wp-frame">
        <h2>{why.framework}</h2>
        <p className="wp-lead">{why.lead}<b>{why.leadEnd}</b></p>
      </Stage>
    </>
  );
}
