'use client';
import {useEffect, useRef} from 'react';
import * as THREE from 'three';
import {canvasFont, loadFont, useLang} from './lang';
import {createStage, turning} from './stage3d';
import {every, noHover} from './standard';
import './careers-piece.css';

/*
  Careers page: a 3x3 puzzle whose one copper piece is "YOU". The page opens with the piece out;
  it locks in, and then every few seconds (every() in standard.ts) it lifts out of the board and drops back into place.
  Same knob, material and light as subsidiaries-tower.tsx. Reduced motion shows the finished
  board; without WebGL there is only the text.
*/
type Beat = {EVERY: number; UP: number; HOLD: number; DOWN: number}; // seconds: from one lift to the next; out, waiting in the air, back in
const SLOW = {UP: 1.1, HOLD: 1, DOWN: .9}, QUICK = {UP: .8, HOLD: .5, DOWN: .7}; // QUICK: touch screens, where it comes round sooner and still rests
const TAB = .25, DEPTH = .28, YOU = 5;   // YOU: right column, middle row. Arabic shows the whole board mirrored
const LINEN = '#cbbcae', COPPER = '#a06a47', PAPER = '#ebe6e1';
/** [top, right, bottom, left] of the nine pieces: 1 knob, -1 socket, 0 flat */
const EDGES = [[0, -1, 1, 0], [0, -1, 1, 1], [0, 0, -1, 1], [-1, -1, -1, 0], [-1, 1, -1, 1], [1, 0, 1, -1], [1, 1, 0, 0], [1, -1, 0, -1], [-1, 0, 0, 1]];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const drop = (t: number) => t * t * (3 - 2 * t) * t; // gathers speed, so the lock reads as a click

/** How far out the piece is (1 out, 0 locked) and how hard the board feels the click, t seconds after it opens */
function beat(t: number, {EVERY, UP, HOLD, DOWN}: Beat) {
  const s = t < HOLD + DOWN ? t + UP : (t - HOLD - DOWN) % EVERY - (EVERY - UP - HOLD - DOWN);
  const out = s < 0 ? 0 : s < UP ? smooth(s / UP) : s < UP + HOLD ? 1 : 1 - drop(clamp((s - UP - HOLD) / DOWN));
  const since = (t - HOLD - DOWN) % EVERY;
  return {out, knock: t < HOLD + DOWN ? 0 : Math.exp(-since * 7) * Math.sin(since * 22)};
}

function side(pts: THREE.Vector2[], x0: number, y0: number, ux: number, uy: number, nx: number, ny: number, s: number) {
  const P = (a: number, o: number) => pts.push(new THREE.Vector2(x0 + ux * a + nx * o, y0 + uy * a + ny * o));
  P(0, 0);
  if (!s) return;
  const R = TAB * .5, n = TAB * .3, y = TAB * .24, c = y + Math.sqrt(R * R - n * n);
  const from = Math.atan2(y - c, -n) + Math.PI * 2, to = Math.atan2(y - c, n);
  const neck = (k: number, dir: number) => P(.5 + dir * n * ((1 - k) ** 2 * 1.7 + 2 * k * (1 - k) * .75 + k * k), k * k * y * s);
  for (let i = 0; i < 6; i++) neck(i / 6, -1);
  for (let i = 0; i <= 20; i++) { const a = mix(from, to, i / 20); P(.5 + Math.cos(a) * R, (c + Math.sin(a) * R) * s); }
  for (let i = 5; i >= 0; i--) neck(i / 6, 1);
}
function outline([t, r, b, l]: number[]) {
  const p: THREE.Vector2[] = [];
  side(p, -.5, -.5, 1, 0, 0, -1, b); side(p, .5, -.5, 0, 1, 1, 0, r); side(p, .5, .5, -1, 0, 0, 1, t); side(p, -.5, .5, 0, -1, -1, 0, l);
  return new THREE.Shape(p);
}
function label(text: string, font: string, dir: number) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = 512;
  g.fillStyle = PAPER; g.font = `700 104px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text.toUpperCase(), 256 + 44 * dir, 262); // off centre, clear of the socket
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function CareersPiece() {
  const root = useRef<HTMLElement>(null);
  const {t: {careers}, ar, dir} = useLang();

  useEffect(() => {
    const sec = root.current!, slot = sec.querySelector<HTMLElement>('.cp-slot')!, canvas = sec.querySelector('canvas')!;
    const tempo = {EVERY: every(), ...(noHover() ? QUICK : SLOW)};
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

    const board = new THREE.Group(), trash: {dispose(): void}[] = [];
    const keep = <T extends {dispose(): void}>(x: T) => { trash.push(x); return x; };
    scene.add(board);
    const pieces = EDGES.map((edges, i) => {
      const color = new THREE.Color(i === YOU ? COPPER : LINEN);
      const geo = keep(new THREE.ExtrudeGeometry(outline(ar ? [edges[0], edges[3], edges[2], edges[1]] : edges), {depth: DEPTH, bevelEnabled: true, bevelThickness: .014, bevelSize: .012, bevelOffset: -.016, bevelSegments: 2}));
      geo.translate(0, 0, -DEPTH / 2);
      const mesh = new THREE.Mesh(geo, [keep(new THREE.MeshLambertMaterial({color})), keep(new THREE.MeshLambertMaterial({color: color.clone().lerp(new THREE.Color('#ffffff'), .16)}))]);
      mesh.castShadow = mesh.receiveShadow = true; mesh.rotation.order = 'ZYX';
      mesh.position.set((i % 3 - 1) * dir, 1 - Math.floor(i / 3), 0);
      board.add(mesh);
      return mesh;
    });
    const you = pieces[YOU], face = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshLambertMaterial({transparent: true})));
    face.position.z = DEPTH / 2 + .017; face.visible = false; you.add(face);

    const mouse = {x: 0, y: 0}, tilt = {x: 0, y: 0};
    let raf = 0, last = 0, clock = 0, seen = false, gone = false, ready = false, still = '';
    // the word is painted once its font is here
    const font = canvasFont(ar);
    loadFont(700, font, careers.you).catch(() => undefined).then(() => {
      if (gone) return;
      face.material.map = keep(label(careers.you, font, dir)); face.material.needsUpdate = true; face.visible = true; still = ''; draw();
    });

    const draw = () => {
      if (!ready) return;
      const {out, knock} = calm ? {out: 0, knock: 0} : beat(clock, tempo);
      board.rotation.set(-.16 + tilt.y * .12 + knock * .012, (-.4 + knock * .022) * dir + tilt.x * .2, .03 * dir);
      you.position.set((1 + out * .42) * dir + tilt.x * out * .4, out * .12 - tilt.y * out * .3, out * 1.5);
      you.rotation.set(out * .22, out * .12 * dir, out * -.23 * dir);
      gl.render(scene, camera);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!ready || (turning() && still)) return;
      if (!turning()) clock += dt;
      tilt.x += (mouse.x - tilt.x) * .08; tilt.y += (mouse.y - tilt.y) * .08;
      // between two lifts nothing moves, so nothing is drawn
      const {out, knock} = beat(clock, tempo), state = [out, knock, tilt.x, tilt.y].map(v => v.toFixed(3)).join();
      if (state === still) return;
      still = state; view3d.pace(now); draw();
    };
    // runs only while the board is on the screen
    const run = () => {
      const on = seen && !calm && !document.hidden;
      if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    io.observe(slot);
    const resize = () => {
      const w = sec.clientWidth, h = sec.clientHeight, view = innerHeight;
      if (!w || !h) return;
      const at = sec.getBoundingClientRect(), box = slot.getBoundingClientRect(), px = 20 * Math.tan(camera.fov * Math.PI / 360) / view;
      gl.setSize(w, h, false); camera.aspect = w / view;
      // look straight at the board, then shift the picture into the slot beside the text
      camera.setViewOffset(w, view, at.left + w / 2 - box.left - box.width / 2, at.top + view / 2 - box.top - box.height / 2, w, h);
      camera.updateProjectionMatrix();
      board.scale.setScalar(Math.min(box.width, box.height) / 400 * 112 * px);
      draw();
    };
    view3d.ready(scene, camera).then(() => { if (!gone) { ready = true; draw(); } });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1;
    };
    const ro = new ResizeObserver(resize); ro.observe(sec); ro.observe(slot);
    document.addEventListener('visibilitychange', run); addEventListener('pointermove', move, {passive: true});
    return () => {
      gone = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', run); removeEventListener('pointermove', move);
      trash.forEach(x => x.dispose()); view3d.dispose();
    };
  }, [careers, ar, dir]);

  return (
    <section ref={root} className="cp">
      <canvas aria-hidden="true" />
      <div className="cp-cols">
        <div>
          <h1>{careers.title}</h1>
          <h2>{careers.head.map(s => <span key={s}>{s} </span>)}</h2>
          {careers.text.map(p => <p key={p}>{p}</p>)}
        </div>
        <div className="cp-slot" />
      </div>
    </section>
  );
}
