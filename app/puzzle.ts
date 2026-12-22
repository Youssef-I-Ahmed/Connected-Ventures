// Puzzle-piece geometry shared by every section of the site.
export type Edges = { t?: number; r?: number; b?: number; l?: number }; // 1 tab out, -1 blank in, 0 flat

/** SVG path for a w x h piece whose body sits at (0,0)-(w,h); tabs overhang by ~1.25*tab.
    `at` moves the top / bottom tab, in px from the left; the middle of the edge when left out. */
export function piecePath(w: number, h: number, e: Edges = {}, tab = Math.min(w, h) * 0.17, at: { t?: number; b?: number } = {}): string {
  const pts: string[] = [];
  const edge = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, s: number, mid?: number) => {
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    const P = (a: number, o: number) => `${(x0 + ux * a + nx * o).toFixed(1)} ${(y0 + uy * a + ny * o).toFixed(1)}`;
    if (!s) { pts.push(`L${P(L, 0)}`); return; }
    const m = mid ?? L / 2, t = tab * 0.55, o = tab * 1.25 * s;
    pts.push(`L${P(m - t, 0)}`);
    pts.push(`C${P(m - t * 0.2, o * 0.35)} ${P(m - t * 2.1, o)} ${P(m, o)}`);
    pts.push(`C${P(m + t * 2.1, o)} ${P(m + t * 0.2, o * 0.35)} ${P(m + t, 0)}`);
    pts.push(`L${P(L, 0)}`);
  };
  edge(0, 0, w, 0, 0, -1, e.t || 0, at.t);
  edge(w, 0, w, h, 1, 0, e.r || 0);
  edge(w, h, 0, h, 0, 1, e.b || 0, at.b === undefined ? undefined : w - at.b);
  edge(0, h, 0, 0, -1, 0, e.l || 0);
  return 'M0 0 ' + pts.join(' ') + ' Z';
}

/** Edges for a cols x rows grid where neighbours interlock (deterministic per seed). */
export function gridEdges(cols: number, rows: number, seed = 7): Required<Edges>[] {
  let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const H: number[] = [], V: number[] = [];
  for (let i = 0; i < cols * rows; i++) { H.push(rnd() > 0.5 ? 1 : -1); V.push(rnd() > 0.5 ? 1 : -1); }
  const out: Required<Edges>[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    out.push({ t: r === 0 ? 0 : -V[(r - 1) * cols + c], b: r === rows - 1 ? 0 : V[i], l: c === 0 ? 0 : -H[i - 1], r: c === cols - 1 ? 0 : H[i] });
  }
  return out;
}
