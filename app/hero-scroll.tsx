'use client';

import Link from 'next/link';
import {iphoneLight} from './standard';
import {useEffect, useRef} from 'react';
import {landscapeScene, portraitScene, PORTRAIT} from './hero-assembly-art';
import {HeroHeadline, prepareHeroHeadline} from './hero-headline';
import {createFloat, FLOAT} from './hero-float';
import {placeOf, scenes} from './one-scroll';
import {useLang} from './lang';
import './hero-scroll.css';

const FRAME_COUNT = 144;
const MAX_CANVAS_PIXELS = 3_000_000;
const SHADOW_ROOM = 40; // around a panel's shadow, in photo pixels
const GLINT = .07; // scroll progress over which light crosses a piece that has just landed
const FLOAT_TRAVEL = 56; // the longest idle drift of a panel, in landscape photo pixels
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  // a bitmap stays decoded, so no frame has to wait for the photo again
  return image.decode().then(() => createImageBitmap(image)).catch(() => image.decode().then(() => image));
}

function cutPanel(cladding: CanvasImageSource, [layerX, layerY]: readonly [number, number], lift: number, piece: typeof landscapeScene.pieces[number]) {
  const outline = new Path2D(piece.path);
  // The paths contain only absolute coordinates. Counting Bézier control points
  // as well as endpoints gives a conservative crop without flattening the curves.
  const numbers = piece.path.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)!.map(Number);
  const xs = numbers.filter((_, i) => i % 2 === 0);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  const x = Math.floor(Math.min(...xs)) - 1;
  const y = Math.floor(Math.min(...ys)) - 1;
  const image = document.createElement('canvas');
  image.width = Math.ceil(Math.max(...xs)) - x + 1;
  image.height = Math.ceil(Math.max(...ys)) - y + 1;
  const ctx = image.getContext('2d')!;
  ctx.translate(-x, -y);
  ctx.clip(outline);
  ctx.drawImage(cladding, layerX, layerY);

  // The panel's bronze side, built once from its own silhouette.
  const tint = document.createElement('canvas');
  tint.width = image.width;
  tint.height = image.height;
  const bronze = tint.getContext('2d')!;
  bronze.drawImage(image, 0, 0);
  bronze.globalCompositeOperation = 'source-in';
  bronze.fillStyle = '#2e211b';
  bronze.fillRect(0, 0, tint.width, tint.height);
  const side = document.createElement('canvas');
  side.width = image.width + Math.ceil(lift);
  side.height = image.height + Math.ceil(lift);
  const thick = side.getContext('2d')!;
  for (let step = lift; step > 0; step--) thick.drawImage(tint, step * .4, step);

  // The soft shadow is painted once, at a quarter of the size; blurring it again on every frame is slow.
  const shadow = document.createElement('canvas');
  shadow.width = Math.ceil((image.width + SHADOW_ROOM * 2) / 4);
  shadow.height = Math.ceil((image.height + SHADOW_ROOM * 2) / 4);
  const soft = shadow.getContext('2d')!;
  soft.scale(.25, .25);
  soft.translate(SHADOW_ROOM - x - 8000, SHADOW_ROOM - y); // the panel itself stays outside the picture
  soft.shadowColor = 'rgba(28, 22, 19, .28)';
  soft.shadowBlur = lift / 4;
  soft.shadowOffsetX = 2000;
  soft.shadowOffsetY = lift * .75 / 4;
  soft.fill(outline);
  return {...piece, outline, image, side, shadow, x, y};
}

function cutReveal(
  plate: CanvasImageSource,
  [plateX, plateY]: readonly [number, number],
  panel: ReturnType<typeof cutPanel>,
  guard: number,
  roofDetail: Path2D,
  leftForeground: Path2D,
) {
  const margin = guard * 3;
  const x = panel.x - margin, y = panel.y - margin;
  const image = document.createElement('canvas');
  image.width = panel.image.width + margin * 2;
  image.height = panel.image.height + margin * 2;
  const ctx = image.getContext('2d')!;
  ctx.translate(-x, -y);
  ctx.lineJoin = 'round';
  ctx.lineWidth = guard * 2;
  ctx.shadowColor = '#000';
  ctx.shadowBlur = guard * 1.4;
  // The guard covers photographic edges that extend past the traced panel.
  // Blend its margin into the original photo to avoid circular cutout lines.
  ctx.fill(panel.outline);
  ctx.stroke(panel.outline);
  ctx.shadowColor = 'transparent';
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(plate, plateX, plateY);
  ctx.globalCompositeOperation = 'destination-out';
  // Preserve the sky and trees beyond the lower left edge of the cladding.
  // Leave room for the photographed edge's antialiasing.
  ctx.save();
  ctx.translate(-2, 0);
  ctx.fill(leftForeground);
  ctx.restore();
  // Keep the photographed parapet where it meets the glass tower.
  ctx.shadowColor = '#000';
  ctx.shadowBlur = guard * .85;
  // Paint only the soft matte. The filled path sits outside the tile.
  ctx.translate(-4000, 0);
  ctx.shadowOffsetX = 4000;
  ctx.fill(roofDetail);
  return {image, x, y};
}

export function HeroScroll() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const {t: {hero}, to} = useLang();

  useEffect(() => {
    const section = root.current, sceneElement = stage.current, surface = canvas.current;
    if (!section || !sceneElement || !surface) return;

    const compact = matchMedia(PORTRAIT);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    // Keep the bookmarked building-only version available for review.
    const animateTitle = new URLSearchParams(window.location.search).get('v') !== '2';
    const heading = section.querySelector<HTMLHeadingElement>('.hs-headline')!;
    const tagline = section.querySelector<HTMLElement>('.hs-copy p')!;
    const ctx = surface.getContext('2d', {alpha: false});
    if (!ctx) return;

    let resetScene = () => {};
    let revision = 0;

    async function prepare() {
      resetScene();
      const request = ++revision;
      if (reduced.matches) return;
      const isPortrait = compact.matches;
      const scene = isPortrait ? portraitScene : landscapeScene;

      let photo: CanvasImageSource, plate: CanvasImageSource, cladding: CanvasImageSource, front: CanvasImageSource;
      try {
        [photo, plate, cladding, front] = await Promise.all([scene.photo, scene.plate, scene.cladding, scene.front].map(loadImage));
      } catch {
        return; // The static photo remains available if the animation assets fail.
      }
      if (request !== revision) return;

      const roofDetail = new Path2D(scene.roofDetail);
      const leftForeground = new Path2D(scene.leftForeground);
      const panels = scene.pieces.map(piece => {
        const panel = cutPanel(cladding, scene.layerOrigin, isPortrait ? 5 : 11, piece);
        return {
          ...panel,
          reveal: cutReveal(plate, scene.plateOrigin, panel, isPortrait ? 12 : 24, roofDetail, leftForeground),
        };
      });
      const assembledAt = Math.max(...panels.map(panel => panel.pose.finish));
      const title = animateTitle ? prepareHeroHeadline(heading, sceneElement!, tagline, assembledAt) : undefined;
      const float = createFloat(FLOAT.building, panels.length);
      const pointer = {x: 0, y: 0, strength: 0};
      let mouse: {x: number; y: number} | null = null;
      let frame = -1, raf = 0, lastTick = 0;
      let active = false;
      let scrollProgress = 0;

      const draw = () => {
        raf = 0;
        const bounds = section!.getBoundingClientRect();
        if (!active) {
          // Image loading can finish after a visitor has already reached Services.
          if (bounds.bottom <= 0 || bounds.top >= innerHeight) return;
          section!.classList.add('has-assembly');
          active = true;
        }

        const stageWidth = sceneElement!.clientWidth;
        const stageHeight = sceneElement!.clientHeight;
        if (!stageWidth || !stageHeight) return;
        const ratio = Math.min(devicePixelRatio || 1, iphoneLight() ? 2 : Infinity, Math.sqrt(MAX_CANVAS_PIXELS / (stageWidth * stageHeight)));
        const width = Math.round(stageWidth * ratio), height = Math.round(stageHeight * ratio);
        const travel = Math.max(1, section!.offsetHeight - stageHeight);
        const progress = clamp(-bounds.top / travel);
        scrollProgress = progress;

        const scale = Math.max(width / scene.width, height / scene.height);
        const left = (width - scene.width * scale) * (isPortrait ? .5 : .56);
        const top = (height - scene.height * scale) / 2;

        // The loose pieces keep moving, so frames keep coming until the last one lands or the hero leaves the screen.
        const floating = progress < assembledAt;
        if (floating) {
          const now = performance.now();
          const seconds = Math.min(.05, (now - lastTick) / 1000);
          lastTick = now;
          if (mouse) {
            pointer.x = mouse.x / stageWidth;
            pointer.y = (mouse.y - sceneElement!.getBoundingClientRect().top) / stageWidth;
          }
          pointer.strength += ((mouse ? FLOAT.mouse : 0) - pointer.strength) * (1 - Math.exp(-seconds * 5));
          float.step(seconds, panels.map(({pivot, pose}) => ({
            x: (left + (pivot[0] + pose.x) * scale) / width,
            y: (top + (pivot[1] + pose.y) * scale) / width,
          })), pointer);
          title?.float(seconds, pointer);
          if (bounds.bottom > 0 && bounds.top < innerHeight) raf = requestAnimationFrame(draw);
        }
        title?.draw(progress);
        const next = Math.round(progress * (FRAME_COUNT - 1));
        if (!floating && next === frame && surface!.width === width && surface!.height === height) return;
        if (surface!.width !== width) surface!.width = width;
        if (surface!.height !== height) surface!.height = height;
        frame = floating ? -1 : next;

        const t = progress;
        ctx!.setTransform(scale, 0, 0, scale, left, top);
        ctx!.imageSmoothingQuality = 'high';
        ctx!.drawImage(photo, 0, 0);

        if (t < assembledAt + GLINT) {
          const positions = panels.map((panel, index) => {
            // The pieces wait closer together on a phone, so they drift less and never cover each other.
            const drift = float.offsets[index], reach = FLOAT_TRAVEL * (isPortrait ? .15 : 1);
            const {pose} = panel;
            const progress = clamp((t - pose.start) / (pose.finish - pose.start));
            const loose = 1 - smoothstep(progress);
            // A piece straightens first and then slides straight in, so its tab meets the socket.
            const turn = 1 - smoothstep(clamp(progress / .72));
            const x = (pose.x + drift.x * reach) * loose;
            const y = Math.min(0, pose.y + drift.y * reach) * loose; // never into the ground
            const glint = clamp((t - pose.finish) / GLINT);
            return {panel, loose, x, y, angle: (pose.angle + drift.angle) * turn, size: 1 - (1 - pose.scale) * loose, glint};
          });
          // Only reveal the areas behind panels that have moved. When one lands,
          // its immediate surroundings return to the original photo with it.
          for (const {panel: {reveal}, loose} of positions) {
            if (!loose) continue;
            ctx!.globalAlpha = smoothstep(clamp(loose / .08));
            ctx!.drawImage(reveal.image, reveal.x, reveal.y);
          }
          ctx!.globalAlpha = 1;
          positions.sort((a, b) => a.loose - b.loose);
          for (const {panel, loose, x, y, angle, size, glint} of positions) {
            const [cx, cy] = panel.pivot;
            ctx!.save();
            ctx!.translate(cx + x, cy + y);
            ctx!.rotate(angle * Math.PI / 180);
            ctx!.scale(size, size);
            ctx!.translate(-cx, -cy);
            if (loose > .002) {
              // The shadow and the bronze side disappear on contact.
              ctx!.globalAlpha = clamp(loose * 4);
              ctx!.drawImage(panel.shadow, panel.x - SHADOW_ROOM, panel.y - SHADOW_ROOM, panel.shadow.width * 4, panel.shadow.height * 4);
              ctx!.drawImage(panel.side, panel.x, panel.y);
              ctx!.globalAlpha = 1;
            }
            ctx!.drawImage(panel.image, panel.x, panel.y);
            if (glint > 0 && glint < 1) {
              // A band of light crosses the piece as it locks into place.
              const {width: w, height: h} = panel.image;
              const middle = glint * 1.6 - .3, stop = (at: number) => clamp(middle + at);
              const light = ctx!.createLinearGradient(panel.x, panel.y, panel.x + w, panel.y + h);
              light.addColorStop(stop(-.3), 'rgba(255, 226, 190, 0)');
              light.addColorStop(stop(0), 'rgba(255, 226, 190, .42)');
              light.addColorStop(stop(.3), 'rgba(255, 226, 190, 0)');
              ctx!.globalCompositeOperation = 'soft-light';
              ctx!.fillStyle = light;
              ctx!.fill(panel.outline);
              ctx!.globalCompositeOperation = 'source-over';
            }
            ctx!.restore();
          }
          // The trees and lamps stand in front of the building, so the pieces pass behind them.
          ctx!.drawImage(front, scene.layerOrigin[0], scene.layerOrigin[1]);
        }

        cue.current?.style.setProperty('--assembly-progress', String(t));
        section!.classList.toggle('assembly-complete', t >= assembledAt);
        section!.classList.add('assembly-ready');
      };

      const schedule = () => { if (!raf) raf = requestAnimationFrame(draw); };
      const follow = (event: PointerEvent) => {
        if (event.pointerType === 'mouse') mouse = {x: event.clientX, y: event.clientY};
      };
      const release = () => { mouse = null; };
      const measure = () => {
        title?.measure();
        title?.draw(scrollProgress);
        schedule();
      };
      const observer = new ResizeObserver(measure);
      observer.observe(sceneElement!);
      observer.observe(heading);
      void document.fonts.ready.then(() => { if (request === revision) measure(); });
      section!.addEventListener('pointermove', follow, {passive: true});
      section!.addEventListener('pointerleave', release);
      window.addEventListener('scroll', schedule, {passive: true});
      window.addEventListener('resize', schedule, {passive: true});
      schedule();
      const noScenes = scenes(section!, () => active ? [{y: placeOf(section!, 1, sceneElement!.clientHeight), t: 2.4}] : []); // the building whole
      resetScene = () => {
        noScenes();
        observer.disconnect();
        section!.removeEventListener('pointermove', follow);
        section!.removeEventListener('pointerleave', release);
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        cancelAnimationFrame(raf);
        section!.classList.remove('has-assembly', 'assembly-ready', 'assembly-complete');
        title?.clear();
      };
    }

    compact.addEventListener('change', prepare);
    reduced.addEventListener('change', prepare);
    void prepare();
    return () => {
      revision++;
      resetScene();
      compact.removeEventListener('change', prepare);
      reduced.removeEventListener('change', prepare);
    };
  }, []);

  return (
    <section ref={root} className="hero-scroll">
      <link rel="preload" as="image" href={portraitScene.photo} media={PORTRAIT} fetchPriority="high" />
      <link rel="preload" as="image" href={landscapeScene.photo} media={`not all and ${PORTRAIT}`} fetchPriority="high" />
      <div ref={stage} className="hero hs-stage">
        <canvas ref={canvas} className="hs-canvas" aria-hidden="true" />
        <div className="hero-copy hs-copy">
          <HeroHeadline />
          <p>{hero.line}</p>
          <Link className="pill" href={to('/contact')}>{hero.start}</Link>
        </div>
        <div ref={cue} className="hs-cue">
          <span>{hero.cue}</span>
          <span className="hs-progress" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
