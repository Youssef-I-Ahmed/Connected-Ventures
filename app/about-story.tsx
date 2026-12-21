'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { piecePath, gridEdges } from './puzzle';
import './about-story.css';
import data from './design-data.json';

// All copy is the Figma text (design-data.json), word for word
const ABOUT = data.about.find(t => t.text.startsWith('As the business'))!.text;
const MISSION = data.about.find(t => t.text.startsWith('To bring together'))!.text;
const VISION = data.about.find(t => t.text.startsWith('To make successful'))!.text;

/*
  About page story: a 4x3 board of real 3D puzzle pieces with the Connected
  infinity printed across it. Load: pieces fly in and lock. Scroll (pinned)
  tells About -> Mission -> Vision: the board comes apart, pieces hover over
  their slots, then snap back together.
*/

const COLS = 4, ROWS = 3, CELL = 1, BW = COLS * CELL, BH = ROWS * CELL;

type Piece = {
  mesh: THREE.Mesh; top: THREE.MeshPhysicalMaterial; home: THREE.Vector3; d: number;
  hover: number; hoverT: number; intro: number; fly: THREE.Vector3; far: THREE.Vector3; rot: THREE.Euler;
};

function shapeFrom(d: string, ox: number, oy: number, s: number) { // our M/L/C/Z path -> THREE.Shape (y flipped)
  const shape = new THREE.Shape(), t = d.match(/[MLCZ]|-?\d*\.?\d+/g)!; let i = 0;
  const P = (): [number, number] => { const x = +t[i++] * s + ox, y = -(+t[i++]) * s + oy; return [x, y]; };
  while (i < t.length) {
    const c = t[i++];
    if (c === 'M') shape.moveTo(...P());
    else if (c === 'L') shape.lineTo(...P());
    else if (c === 'C') { const a = P(), b = P(), e = P(); shape.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]); }
  }
  return shape;
}

export function AboutStory() {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const hero = heroRef.current!, canvas = canvasRef.current!;
    gsap.registerPlugin(ScrollTrigger);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const M = reduce ? 0 : 1;
    let disposed = false, raf = 0;

    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
    catch { hero.classList.add('hz-nogl'); return; } // no WebGL: copy still works
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0, 15);
    const key = new THREE.DirectionalLight(0xffe9d6, 2.6);
    key.position.set(-4, 6, 9); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0008;
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xb07a55, 1.6); rim.position.set(6, -2, -4); scene.add(rim);
    scene.add(new THREE.AmbientLight(0x3a2519, 0.6));

    /* ---------- the picture printed across the board ---------- */
    const pic = document.createElement('canvas'); pic.width = 2048; pic.height = 1536;
    const g = pic.getContext('2d')!;
    const tex = new THREE.CanvasTexture(pic);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    tex.repeat.set(1 / BW, 1 / BH); // cap UVs are board-space coordinates
    const paint = (img?: HTMLImageElement) => {
      const W = pic.width, H = pic.height;
      const grd = g.createRadialGradient(W * 0.5, H * 0.45, 50, W * 0.5, H * 0.5, W * 0.7);
      grd.addColorStop(0, '#f4efe9'); grd.addColorStop(1, '#d6cabe');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(80,50,30,${Math.random() * 0.035})`; g.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 3, 2 + Math.random() * 3); }
      if (img) { const w = W * 0.78, h = w * (43.15 / 88.88); g.drawImage(img, (W - w) / 2, (H - h) / 2 - H * 0.03, w, h); }
      g.fillStyle = '#7a5340'; g.font = '700 46px Inter, Arial, sans-serif'; g.textAlign = 'center';
      (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '14px';
      g.fillText('CONNECTIONS THAT EMPOWER', W / 2, H * 0.86);
      tex.needsUpdate = true;
    };
    paint();
    const logo = new Image();
    logo.onload = () => !disposed && paint(logo);
    logo.src = '/assets/logo.svg';

    /* ---------- pieces ---------- */
    const sideMat = new THREE.MeshPhysicalMaterial({ color: 0x7a5340, metalness: 0.7, roughness: 0.38, clearcoat: 0.4 });
    const board = new THREE.Group(), tilt = new THREE.Group();
    tilt.add(board); scene.add(tilt);
    const R = gsap.utils.random;
    const pieces: Piece[] = gridEdges(COLS, ROWS, 4).map((e, i) => {
      const c = i % COLS, r = (i / COLS) | 0, ox = c * CELL, oy = BH - r * CELL;
      const geo = new THREE.ExtrudeGeometry(shapeFrom(piecePath(100, 100, e, 17), ox, oy, CELL / 100),
        { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.022, bevelSegments: 3, curveSegments: 14 });
      const cx = ox + CELL / 2, cy = oy - CELL / 2;
      geo.translate(-cx, -cy, -0.07);
      geo.scale(0.975, 0.975, 1); // hairline gaps so every seam reads
      const top = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.55, metalness: 0.05, clearcoat: 0.25, emissive: 0xb07a55, emissiveIntensity: 0 });
      const mesh = new THREE.Mesh(geo, [top, sideMat]);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.i = i;
      board.add(mesh);
      const home = new THREE.Vector3(cx - BW / 2, cy - BH / 2, 0);
      return {
        mesh, top, home, d: Math.random(), hover: 0, hoverT: 0, intro: 1,
        fly: new THREE.Vector3(R(-7, 7), R(-5, 5), R(-4, 6)),
        far: new THREE.Vector3(home.x * 1.5 + R(-0.6, 1.4), home.y * 1.9 + R(-0.9, 0.9), R(-2.5, 3)),
        rot: new THREE.Euler(R(-2.4, 2.4), R(-2.4, 2.4), R(-1.8, 1.8)),
      };
    });

    /* ---------- layout ---------- */
    const S = { apart: 0, hoverOver: 0, faceX: -0.42, faceY: -0.32, glow: 0, introRot: 0 };
    const L = { x: 0, y: 0, s: 1 };
    const resize = () => {
      const W = hero.clientWidth, H = hero.clientHeight, mobile = W < 860;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.position.z = mobile ? 15 / Math.min(1, camera.aspect * 1.5) : 15 / Math.min(1, camera.aspect / 1.55);
      camera.updateProjectionMatrix();
      L.x = mobile ? 0 : 2.5; L.y = mobile ? 2.3 : 0; L.s = mobile ? 0.82 : 1.25;
    };
    addEventListener('resize', resize); resize();

    /* ---------- pointer: spring tilt + hover lift ---------- */
    const ndc = new THREE.Vector2(9, 9), tgt = { x: 0, y: 0 }, sm = { x: 0, y: 0 }, vl = { x: 0, y: 0 };
    const ray = new THREE.Raycaster();
    let hovered: Piece | null = null;
    const onMove = (e: PointerEvent) => { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); tgt.x = ndc.x; tgt.y = ndc.y; };
    addEventListener('pointermove', onMove);

    /* ---------- render loop (paused off-screen) ---------- */
    const clock = new THREE.Clock();
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(hero);
    const ss = (x: number) => x * x * (3 - 2 * x);
    const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
      for (const k of ['x', 'y'] as const) { const f = (tgt[k] - sm[k]) * 80 - vl[k] * 13; vl[k] += f * dt; sm[k] += vl[k] * dt; }
      tilt.position.set(L.x, L.y + Math.sin(t * 0.7) * 0.05 * M, 0);
      tilt.scale.setScalar(L.s);
      tilt.rotation.set(S.faceX - sm.y * 0.12 * M, S.faceY + S.introRot + sm.x * 0.2 * M, 0);

      if (fine && S.apart < 0.2) {
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(board.children, false)[0];
        const h = hit ? pieces[hit.object.userData.i as number] : null;
        if (h !== hovered) { if (hovered) hovered.hoverT = 0; hovered = h; if (h) h.hoverT = 1; canvas.style.cursor = h ? 'grab' : ''; }
      } else if (hovered) { hovered.hoverT = 0; hovered = null; canvas.style.cursor = ''; }

      for (const p of pieces) {
        p.hover += (p.hoverT - p.hover) * (1 - Math.exp(-dt * 14));
        const a = ss(clamp01((S.apart - p.d * 0.35) / 0.65));      // each piece leaves at its own moment
        const hov = ss(clamp01((S.hoverOver - p.d * 0.3) / 0.7));
        const m = p.mesh;
        m.position.copy(p.home).lerp(p.far, a);
        m.position.z += hov * (0.5 + p.d * 0.5) + p.hover * 0.32 + Math.sin(a * Math.PI) * 0.8;
        m.position.addScaledVector(p.fly, p.intro);
        m.rotation.set(
          p.rot.x * (a + p.intro) + hov * 0.12 * Math.sin(t + p.d * 6) * M - p.hover * 0.12,
          p.rot.y * (a + p.intro) + hov * 0.1 * Math.cos(t * 0.8 + p.d * 6) * M,
          p.rot.z * (a + p.intro * 0.6));
        if (a > 0.01 || hov > 0.01) m.position.y += Math.sin(t * 0.9 + p.d * 9) * 0.06 * (a + hov) * M;
        p.top.emissiveIntensity = S.glow * 0.25 + p.hover * 0.12;
      }
      renderer.render(scene, camera);
    };

    /* ---------- copy choreography ---------- */
    const ctx = gsap.context(() => {}, hero);
    const steps = gsap.utils.toArray<HTMLElement>('.hz-step', hero);
    const lines = (s: HTMLElement) => s.querySelectorAll('.hz-line>span');
    const rest = (s: HTMLElement) => s.querySelectorAll('.hz-kicker,.hz-sub,.hz-actions');
    const num = hero.querySelector<HTMLElement>('.hz-num>div')!;
    const bars = gsap.utils.toArray<HTMLElement>('.hz-bars b', hero);
    // explicit from/to values: scrolling back always restores the copy, even mid-intro
    const swap = (tl: gsap.core.Timeline, from: number, to: number, at: number) => {
      tl.fromTo(lines(steps[from]), { yPercent: 0 }, { yPercent: -110, duration: 0.45, stagger: 0.05, ease: 'power3.in', immediateRender: false }, at)
        .fromTo(rest(steps[from]), { opacity: 1, y: 0 }, { opacity: 0, y: -10, duration: 0.35, ease: 'power2.in', immediateRender: false }, at)
        .set(steps[from], { visibility: 'hidden' }, at + 0.55)
        .set(steps[to], { visibility: 'visible' }, at + 0.4)
        .fromTo(lines(steps[to]), { yPercent: 110 }, { yPercent: 0, duration: 0.7, stagger: 0.08, ease: 'expo.out', immediateRender: false }, at + 0.45)
        .fromTo(rest(steps[to]), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'expo.out', immediateRender: false }, at + 0.55);
    };

    const start = () => {
      if (disposed) return;
      tick();
      ctx.add(() => {
        const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
        if (reduce) { pieces.forEach(p => (p.intro = 0)); intro.from(steps[0].children, { opacity: 0, duration: 0.6, stagger: 0.08 }); }
        else {
          // pieces fly in and lock, centre first, gaps shrinking as the board fills
          const order = pieces.map((_, i) => i).sort((a, b) => pieces[a].home.length() - pieces[b].home.length());
          order.forEach((i, k) => intro.to(pieces[i], { intro: 0, duration: 1.5, ease: 'power3.out' }, 0.1 + Math.pow(k, 0.8) * 0.12));
          intro.from(S, { introRot: -0.6, duration: 2.6, ease: 'power3.out' }, 0)
            .to(S, { glow: 1, duration: 0.2, ease: 'power2.out' }, 1.9).to(S, { glow: 0, duration: 0.8, ease: 'power2.out' }, 2.1)
            .from(lines(steps[0]), { yPercent: 110, duration: 1.3, stagger: 0.14 }, 0.5)
            .from(rest(steps[0]), { opacity: 0, y: 16, duration: 1, stagger: 0.1 }, 0.8)
            .from('.hz-ticker,.hz-foot', { opacity: 0, duration: 1 }, 1.4);
        }
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
          trigger: hero, start: 'top top', end: '+=300%', pin: true, scrub: reduce ? true : 1,
          onUpdate: self => {
            const p = self.progress * 3;
            num.style.transform = `translateY(${-Math.min(2, Math.floor(p * 0.999 + 0.1)) * (100 / 3)}%)`;
            bars.forEach((b, i) => (b.style.transform = `scaleX(${Math.min(1, Math.max(0, p - i))})`));
          },
        } });
        swap(tl, 0, 1, 0.3);   // About -> Mission: the board comes apart
        tl.fromTo(S, { apart: 0, faceX: -0.42, faceY: -0.32 }, { apart: 1, faceX: -0.2, faceY: 0.1, duration: 1.8, ease: 'power1.inOut', immediateRender: false }, 0.2);
        swap(tl, 1, 2, 2.3);   // Mission -> Vision: pieces find their slots and hover above them
        tl.to(S, { apart: 0, hoverOver: 1, faceX: -0.55, faceY: 0.05, duration: 1.8, ease: 'power2.inOut' }, 2.2);
        // finale: they drop in and lock
        tl.to(S, { hoverOver: 0, faceX: -0.18, faceY: -0.12, duration: 1.1, ease: 'expo.in' }, 4.2)
          .to(S, { glow: 1, duration: 0.15 }, 5.3).to(S, { glow: 0, duration: 0.6 }, 5.45)
          .to({}, { duration: 0.6 }, 6.0);
      });
    };
    const fontsReady = Promise.all([document.fonts.ready, document.fonts.load('700 46px Inter')]).catch(() => undefined);
    fontsReady.then(start);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ctx.revert();
      io.disconnect();
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onMove);
      board.children.forEach(m => (m as THREE.Mesh).geometry.dispose());
      pieces.forEach(p => p.top.dispose()); sideMat.dispose(); tex.dispose(); pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <section className="hz" ref={heroRef} id="about" aria-label="About, mission and vision" data-theme="dark">
      <canvas className="hz-gl" ref={canvasRef} aria-hidden="true" />
      <div className="hz-copy">
        <div className="hz-step">
          <p className="hz-kicker"><b>01</b><i /></p>
          <h1 className="hz-h"><span className="hz-line"><span>About</span></span></h1>
          <p className="hz-sub hz-long">{ABOUT}</p>
        </div>
        <div className="hz-step">
          <p className="hz-kicker"><b>02</b><i /></p>
          <h2 className="hz-h"><span className="hz-line"><span><span className="hz-serif">Mission</span></span></span></h2>
          <p className="hz-sub">{MISSION}</p>
        </div>
        <div className="hz-step">
          <p className="hz-kicker"><b>03</b><i /></p>
          <h2 className="hz-h"><span className="hz-line"><span><span className="hz-serif">Vision</span></span></span></h2>
          <p className="hz-sub">{VISION}</p>
        </div>
      </div>
      <div className="hz-ticker" aria-hidden="true">
        <div className="hz-num"><div><span>01</span><span>02</span><span>03</span></div></div>
        <small>/ 03</small>
        <div className="hz-bars"><i><b /></i><i><b /></i><i><b /></i></div>
      </div>
      <div className="hz-foot" aria-hidden="true"><span className="hz-mouse"><span />Scroll</span></div>
    </section>
  );
}
