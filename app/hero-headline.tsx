import {Fragment} from 'react';
import {createFloat, FLOAT, type Pointer} from './hero-float';

const WORDS = [['CON', 'NEC', 'TIONS'], ['TH', 'AT'], ['EM', 'POW', 'ER.']];
/**
 * Where each chunk waits, in em and degrees. Every chunk stays beside its own place and in
 * reading order, so the title can be read at any moment and no two chunks ever cross.
 */
const RESTS = [
  {x: 0, y: -.34, angle: -4}, {x: .16, y: -.06, angle: 3}, {x: .34, y: -.36, angle: -2.5},
  {x: 0, y: .02, angle: 3}, {x: .1, y: .22, angle: -4}, {x: .2, y: .02, angle: 3},
  {x: .32, y: .22, angle: -3}, {x: .44, y: .02, angle: 4},
];
const START = .1; // scroll progress at which the first chunk sets off
const STAGGER = .55; // share of the scroll spent on waiting for one's turn
const FLOAT_TRAVEL = .3; // the longest idle drift, in em
const CAP_BOX = .76; // height of the capitals with a little air, in em; the text has no descenders

const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max);
/** Keeps a resting place far enough from its limits for the piece to float. */
const withRoom = (value: number, min: number, max: number, room: number) =>
  max - min < room * 2 ? (min + max) / 2 : clamp(value, min + room, max - room);

export function HeroHeadline() {
  return (
    <h1 className="hs-headline" aria-label="CONNECTIONS THAT EMPOWER.">
      {WORDS.map((chunks, word) => (
        <Fragment key={chunks[0]}>
          <span className="hs-headline-word">
            <span className="hs-headline-text">{chunks.join('')}</span>
            {chunks.map(chunk => (
              <span key={chunk} className="hs-headline-chunk" aria-hidden="true">{chunk}</span>
            ))}
          </span>
          {word === 0 ? <br /> : word === 1 ? ' ' : null}
        </Fragment>
      ))}
    </h1>
  );
}

export function prepareHeroHeadline(heading: HTMLHeadingElement, stage: HTMLElement, tagline: HTMLElement, assembledAt: number) {
  // The title is whole by the time the last building panel lands.
  const end = assembledAt;
  const spread = (end - START) * STAGGER;
  const words = Array.from(heading.querySelectorAll<HTMLElement>('.hs-headline-word'));
  const range = document.createRange();

  function measure() {
    const fontSize = parseFloat(getComputedStyle(heading).fontSize);
    const stageBox = stage.getBoundingClientRect();
    const bottom = (tagline.getBoundingClientRect().top - stageBox.top + 2) / fontSize;
    const header = document.querySelector<HTMLElement>('.header')?.offsetHeight ?? 0;
    const top = Math.min(header, stageBox.height * .2) / fontSize;
    const inset = 8 / fontSize;
    const measured = words.flatMap((word, wordIndex) => {
      const text = word.querySelector('.hs-headline-text')!.firstChild!;
      const box = word.getBoundingClientRect();
      let offset = 0;
      const offsetAt = (position: number) => {
        if (position === text.textContent!.length) return box.width / fontSize;
        range.setStart(text, position);
        range.setEnd(text, position + 1);
        return (range.getBoundingClientRect().left - box.left) / fontSize;
      };
      return Array.from(word.querySelectorAll<HTMLElement>('.hs-headline-chunk')).map(element => {
        const left = offsetAt(offset);
        offset += element.textContent!.length;
        const width = offsetAt(offset) - left;
        element.style.left = `${left}em`;
        element.style.transformOrigin = `${width / 2}em .56em`;
        return {
          element, width, wordIndex,
          cx: (box.left - stageBox.left) / fontSize + left + width / 2,
          cy: (box.top - stageBox.top) / fontSize + .56,
        };
      });
    });

    return measured.map((piece, i) => {
      const {angle, ...rest} = RESTS[i];
      const rank = i / (measured.length - 1);
      const radians = Math.abs(angle) * Math.PI / 180;
      const halfWidth = (piece.width * Math.cos(radians) + CAP_BOX * Math.sin(radians)) / 2;
      const halfHeight = (piece.width * Math.sin(radians) + CAP_BOX * Math.cos(radians)) / 2;
      const room = FLOAT.text.amount * FLOAT_TRAVEL;
      const x = withRoom(
        rest.x,
        inset + halfWidth - piece.cx,
        stageBox.width / fontSize - inset - halfWidth - piece.cx,
        room,
      );
      const y = withRoom(
        rest.y,
        Math.min(0, top + halfHeight - piece.cy),
        Math.max(0, bottom - halfHeight - piece.cy),
        room,
      );
      return {
        ...piece, x, y, angle, bottom,
        start: START + rank * spread,
        end: end - (1 - rank) * spread,
      };
    });
  }

  const rest = () => {
    const stageWidth = stage.clientWidth / parseFloat(getComputedStyle(heading).fontSize);
    return pieces.map(piece => ({x: (piece.cx + piece.x) / stageWidth, y: (piece.cy + piece.y) / stageWidth}));
  };
  let pieces = measure(), bodies = rest();
  const float = createFloat(FLOAT.text, pieces.length);
  return {
    measure() { pieces = measure(); bodies = rest(); },
    float(seconds: number, pointer: Pointer) { float.step(seconds, bodies, pointer); },
    draw(progress: number) {
      heading.toggleAttribute('data-scrambled', progress < end);
      if (progress >= end) return;
      const placed = pieces.map((piece, index) => {
        const drift = float.offsets[index];
        const travel = clamp((progress - piece.start) / (piece.end - piece.start));
        const loose = 1 - travel * travel * (3 - 2 * travel);
        return {piece, drift, loose, x: (piece.x + drift.x * FLOAT_TRAVEL) * loose, y: (piece.y + drift.y * FLOAT_TRAVEL) * loose};
      });
      // Floating pieces nudge each other aside instead of covering a neighbour's letters.
      placed.forEach((a, i) => placed.slice(i + 1).forEach(b => {
        const dx = b.piece.cx + b.x - a.piece.cx - a.x, dy = b.piece.cy + b.y - a.piece.cy - a.y;
        const overX = (a.piece.width + b.piece.width) / 2 - Math.abs(dx);
        const overY = CAP_BOX - Math.abs(dy);
        if (overX <= 0 || overY <= 0) return;
        // Mostly along the shorter way out, blended so that nothing jumps when that way changes.
        const push = Math.min(a.loose, b.loose) ** 4 / (overX ** 2 + overY ** 2) / 2;
        const pushX = Math.sign(dx) * overX * overY ** 2 * push, pushY = Math.sign(dy) * overY * overX ** 2 * push;
        a.x -= pushX; b.x += pushX;
        a.y -= pushY; b.y += pushY;
      }));
      for (const {piece, drift, loose, x, y: free} of placed) {
        const angle = (piece.angle + drift.angle) * loose;
        const radians = Math.abs(angle) * Math.PI / 180;
        const bottomOffset = (
          piece.width * Math.sin(radians) + CAP_BOX * Math.cos(radians)
        ) / 2;
        const y = Math.min(free, piece.bottom - piece.cy - bottomOffset);
        piece.element.style.transform = loose ? `translate(${x}em, ${y}em) rotate(${angle}deg)` : '';
      }
    },
    clear() { heading.removeAttribute('data-scrambled'); },
  };
}
