import {Fragment} from 'react';
import {useLang} from './lang';
import {createFloat, FLOAT, type Pointer} from './hero-float';

const PRESET = {
  x: .42, y: .85, angle: 0, size: .08, swap: .65, seed: 7,
  start: .31, end: 1, stagger: .6, guard: true,
};
const FLOAT_TRAVEL = .3; // the longest idle drift, in em
const CAP_BOX = .76; // height of the capitals with a little air, in em; the English has no descenders
// Arabic letters hang under the line and the lines are taller, see arabic.css; its seed is one whose pieces keep clear of each other
const LATIN = {capBox: CAP_BOX, middle: .56, seed: PRESET.seed}, ARABIC = {capBox: 1.05, middle: .7, seed: 3519}

const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max);
/** Keeps a resting place far enough from its limits for the piece to float. */
const withRoom = (value: number, min: number, max: number, room: number) =>
  max - min < room * 2 ? (min + max) / 2 : clamp(value, min + room, max - room);

function randomFrom(seed: number) {
  return () => {
    seed = (seed + 1831565813) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const orderByDraw = (values: number[], random: () => number) => values
  .map(value => ({value, draw: random()}))
  .sort((a, b) => a.draw - b.draw)
  .map(({value}) => value);

function arrangeChunks(count: number, seed: number) {
  const random = randomFrom(seed);
  const magnitude = () => .45 + .55 * random();
  const chunks = Array.from({length: count}, (_, index) => {
    const parity = index % 2 ? 1 : -1;
    const direction = random() < .82 ? parity : -parity;
    return {
      x: (random() < .5 ? -1 : 1) * magnitude(),
      y: direction * magnitude(),
      angle: (random() < .72 ? -direction : direction) * magnitude(),
      scale: random() * 2 - 1,
      rank: random(),
    };
  });
  [...chunks].sort((a, b) => a.rank - b.rank)
    .forEach((chunk, index) => { chunk.rank = index / (chunks.length - 1); });

  const swapRandom = randomFrom(seed + 977);
  const order = orderByDraw(chunks.map((_, index) => index), swapRandom);
  const neighbors = order.map(() => orderByDraw([1, -1, 2, -2, 3, -3], swapRandom));
  const swaps = new Map<number, number>();
  const swapCount = Math.round(PRESET.swap * chunks.length / 2);
  for (const [index, from] of order.entries()) {
    if (swaps.size >= swapCount * 2) break;
    if (swaps.has(from)) continue;
    const to = neighbors[index].map(offset => from + offset)
      .find(candidate => candidate >= 0 && candidate < chunks.length && !swaps.has(candidate));
    if (to === undefined) continue;
    swaps.set(from, to);
    swaps.set(to, from);
  }
  return {chunks, swaps};
}

/** A piece of an Arabic word keeps the joined shape of its letters: a zero width joiner stands in for the neighbour. */
const JOINER = '\u200d', ALONE = /[^\u0628\u062a-\u062e\u0633-\u063a\u0641-\u0647\u064a]$/; // letters that don't join the next one
const joined = (chunks: string[], i: number) =>
  (i && !ALONE.test(chunks[i - 1]) ? JOINER : '') + chunks[i] + (i < chunks.length - 1 && !ALONE.test(chunks[i]) ? JOINER : '');

export function HeroHeadline() {
  const {t: {hero}} = useLang();
  return (
    <h1 className="hs-headline" aria-label={hero.label}>
      {hero.words.map((chunks, word) => (
        <Fragment key={chunks[0]}>
          <span className="hs-headline-word">
            <span className="hs-headline-text">{chunks.join('')}</span>
            {chunks.map((chunk, i) => (
              <span key={chunk} className="hs-headline-chunk" aria-hidden="true">{joined(chunks, i)}</span>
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
  const end = Math.min(PRESET.end, assembledAt);
  const spread = (end - PRESET.start) * .7 * PRESET.stagger;
  const words = Array.from(heading.querySelectorAll<HTMLElement>('.hs-headline-word'));
  const range = document.createRange(), rtl = getComputedStyle(heading).direction === 'rtl', {capBox, middle, seed} = rtl ? ARABIC : LATIN;
  const arrangement = arrangeChunks(heading.querySelectorAll('.hs-headline-chunk').length, seed);

  function measure() {
    const fontSize = parseFloat(getComputedStyle(heading).fontSize);
    const stageBox = stage.getBoundingClientRect();
    const bottom = (tagline.getBoundingClientRect().top - stageBox.top + 2) / fontSize;
    const header = document.querySelector<HTMLElement>('.header')?.offsetHeight ?? 0;
    const top = PRESET.guard ? Math.min(header, stageBox.height * .2) / fontSize : 0;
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
        let left = offsetAt(offset), width: number;
        const from = offset;
        offset += element.textContent!.replaceAll(JOINER, '').length;
        if (rtl) {
          range.setStart(text, from);
          range.setEnd(text, offset);
          const part = range.getBoundingClientRect();
          left = (part.left - box.left) / fontSize;
          width = part.width / fontSize;
        } else width = offsetAt(offset) - left;
        element.style.left = `${left}em`;
        element.style.transformOrigin = `${width / 2}em ${middle}em`;
        return {
          element, width, wordIndex,
          cx: (box.left - stageBox.left) / fontSize + left + width / 2,
          cy: (box.top - stageBox.top) / fontSize + middle,
        };
      });
    });

    return measured.map((piece, i) => {
      const motion = arrangement.chunks[i];
      const target = measured[arrangement.swaps.get(i) ?? i];
      const angle = motion.angle * PRESET.angle;
      const scale = 1 + motion.scale * PRESET.size;
      const radians = Math.abs(angle) * Math.PI / 180;
      const halfWidth = (piece.width * Math.cos(radians) + capBox * Math.sin(radians)) * scale / 2;
      const halfHeight = (piece.width * Math.sin(radians) + capBox * Math.cos(radians)) * scale / 2;
      const room = FLOAT.text.amount * FLOAT_TRAVEL;
      const x = withRoom(
        motion.x * PRESET.x + target.cx - piece.cx,
        inset + halfWidth - piece.cx,
        stageBox.width / fontSize - inset - halfWidth - piece.cx,
        room,
      );
      const y = withRoom(
        (motion.y - (piece.wordIndex ? .2 : .95)) * PRESET.y + target.cy - piece.cy,
        Math.min(0, top + halfHeight - piece.cy),
        PRESET.guard ? Math.max(0, bottom - halfHeight - piece.cy) : Infinity,
        room,
      );
      return {
        ...piece, x, y, angle, scale, bottom,
        start: PRESET.start + motion.rank * spread,
        end: end - (1 - motion.rank) * spread,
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
        const overX = (a.piece.width * a.piece.scale + b.piece.width * b.piece.scale) / 2 - Math.abs(dx);
        const overY = capBox * (a.piece.scale + b.piece.scale) / 2 - Math.abs(dy);
        if (overX <= 0 || overY <= 0) return;
        // Mostly along the shorter way out, blended so that nothing jumps when that way changes.
        const push = Math.min(a.loose, b.loose) ** 4 / (overX ** 2 + overY ** 2) / 2;
        const pushX = Math.sign(dx) * overX * overY ** 2 * push, pushY = Math.sign(dy) * overY * overX ** 2 * push;
        a.x -= pushX; b.x += pushX;
        a.y -= pushY; b.y += pushY;
      }));
      for (const {piece, drift, loose, x, y: free} of placed) {
        const angle = (piece.angle + drift.angle) * loose;
        const scale = 1 + (piece.scale - 1) * loose;
        const radians = Math.abs(angle) * Math.PI / 180;
        const bottomOffset = (
          piece.width * Math.sin(radians) + capBox * Math.cos(radians)
        ) * scale / 2;
        const y = PRESET.guard ? Math.min(free, piece.bottom - piece.cy - bottomOffset) : free;
        piece.element.style.transform = loose ? `translate(${x}em, ${y}em) rotate(${angle}deg) scale(${scale})` : '';
      }
    },
    clear() { heading.removeAttribute('data-scrambled'); },
  };
}
