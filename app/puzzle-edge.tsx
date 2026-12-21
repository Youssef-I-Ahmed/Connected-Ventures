import type {CSSProperties} from 'react';
import './puzzle-edge.css';

// Seam between two sections: the lower section pushes a row of puzzle tabs up
// into the one above, so every section reads as the next piece clicking in.
// `color` is the lower section's background. `line` draws the same edge as a
// hairline, for two sections that share a background (e.g. above the footer).
export function PuzzleEdge({color, line = false}: {color?: string; line?: boolean}) {
  return (
    <div className={'pz-seam' + (line ? ' is-line' : '')} style={color ? {'--pz-color': color} as CSSProperties : undefined} aria-hidden="true">
      <i />
    </div>
  );
}
