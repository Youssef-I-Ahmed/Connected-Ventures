import * as THREE from 'three';
import {iphoneLight} from './standard';

/*
  What every 3D page shares: how the renderer is set up, and how it stays smooth on a weak graphics card.
  The picture starts sharp; if frames come late its resolution steps down, and the next page starts from there.
  Phones have small screens with very fine pixels: they get the screen's own sharpness, and never go under two pixels per CSS
  pixel. (An iPhone in low power mode draws 30 frames a second whatever the page does, which used to take it down to .8.)
*/
const SCREEN = {sharpest: 1.75, softest: .8, shadow: 1}, PHONE = {sharpest: 3, softest: 2, shadow: 2}, IPHONE = {sharpest: 2, softest: 2, shadow: 1}, LATE = 23; // canvas pixels per CSS pixel; ms per frame
const isPhone = () => matchMedia('(hover: none)').matches && Math.min(screen.width, screen.height) <= 500;
let level = Infinity; // shared by the pages, so each one doesn't have to find out again

/** True while a page is turning (app/page-turn.tsx): draw one picture, then wait. */
export const turning = () => document.documentElement.hasAttribute('data-turn');

export function createStage(canvas: HTMLCanvasElement, shadow: {light: THREE.DirectionalLight; size?: number}) {
  const limit = isPhone() ? iphoneLight() ? IPHONE : PHONE : SCREEN;
  const gl = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  gl.debug.checkShaderErrors = false; // the check makes the browser wait for every shader
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  shadow.light.castShadow = true; shadow.light.shadow.mapSize.setScalar((shadow.size ?? 1024) * limit.shadow);
  const top = Math.min(limit.sharpest, devicePixelRatio || 1), floor = Math.min(limit.softest, top);
  gl.setPixelRatio(Math.max(floor, Math.min(top, level)));

  let last = 0, times: number[] = [], gone = false;
  return {
    gl,
    /** Call before drawing a frame that directly follows another one. Returns how much of the way to the scroll the picture goes
        in this frame: by the clock, so on a slow computer the scene still ends with the scroll and not after the footer is there. */
    pace(now: number) {
      const ms = now - last, share = ms > 600 ? .16 : 1 - .84 ** (ms / 16.7); last = now;
      if (ms > 600) { times = []; return share; } // the first frame after a rest
      times.push(ms);
      if (times.length < 16) return share;
      const typical = times.sort((a, b) => a - b)[8], ratio = gl.getPixelRatio(); times = [];
      if (typical > LATE && ratio > floor) { level = Math.max(floor, ratio * (typical > 40 ? .7 : .85)); gl.setPixelRatio(level); }
      return share;
    },
    /** Shaders are prepared without blocking the page. (three's own compileAsync throws if the page is left meanwhile.) */
    async ready(scene: THREE.Scene, camera: THREE.Camera) {
      gl.compile(scene, camera);
      const waiting = () => (gl.info.programs as unknown as {isReady(): boolean}[] | null)?.some(p => !p.isReady());
      while (!gone && waiting()) await new Promise(done => setTimeout(done, 10));
    },
    dispose() {
      gone = true;
      gl.dispose();
      // give the graphics memory back at once, unless React is about to use the same canvas again (development)
      setTimeout(() => { if (!canvas.isConnected) gl.forceContextLoss(); }, 0);
    },
  };
}
