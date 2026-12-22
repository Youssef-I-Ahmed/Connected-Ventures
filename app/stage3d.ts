import * as THREE from 'three';

/*
  What every 3D page shares: how the renderer is set up, and how it stays smooth on a weak graphics card.
  The picture starts sharp; if frames come late its resolution steps down, and the next page starts from there.
*/
const SHARPEST = 1.75, SOFTEST = .8, LATE = 23; // canvas pixels per CSS pixel; ms per frame
let level = Infinity; // shared by the pages, so each one doesn't have to find out again

/** True while a page is turning (app/page-turn.tsx): draw one picture, then wait. */
export const turning = () => document.documentElement.hasAttribute('data-turn');

export function createStage(canvas: HTMLCanvasElement, shadow: {light: THREE.DirectionalLight; size?: number}) {
  const gl = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  gl.debug.checkShaderErrors = false; // the check makes the browser wait for every shader
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  shadow.light.castShadow = true; shadow.light.shadow.mapSize.setScalar(shadow.size ?? 1024);
  const top = Math.min(SHARPEST, devicePixelRatio || 1);
  gl.setPixelRatio(Math.min(top, level));

  let last = 0, times: number[] = [], gone = false;
  return {
    gl,
    /** Call before drawing a frame that directly follows another one. */
    pace(now: number) {
      const ms = now - last; last = now;
      if (ms > 600) { times = []; return; } // the first frame after a rest
      times.push(ms);
      if (times.length < 16) return;
      const typical = times.sort((a, b) => a - b)[8], ratio = gl.getPixelRatio(); times = [];
      if (typical > LATE && ratio > SOFTEST) { level = Math.max(SOFTEST, ratio * (typical > 40 ? .7 : .85)); gl.setPixelRatio(level); }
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
