import {Fragment} from 'react';

const WORDS = [['CON', 'NEC', 'TIONS'], ['TH', 'AT'], ['EM', 'POW', 'ER.']];
const PRESET = {
  x: .42, y: .85, angle: 0, size: .08, swap: .65, seed: 7,
  start: .31, end: 1, stagger: .6, guard: true,
};
const CAP_BOX = .76; // height of the capitals with a little air, in em; the text has no descenders

const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max);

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

function arrangeChunks() {
  const random = randomFrom(PRESET.seed);
  const magnitude = () => .45 + .55 * random();
  const chunks = WORDS.flat().map((_, index) => {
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

  const swapRandom = randomFrom(PRESET.seed + 977);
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

const arrangement = arrangeChunks();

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
  const end = Math.min(PRESET.end, assembledAt);
  const spread = (end - PRESET.start) * .7 * PRESET.stagger;
  const words = Array.from(heading.querySelectorAll<HTMLElement>('.hs-headline-word'));
  const range = document.createRange();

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
      const motion = arrangement.chunks[i];
      const target = measured[arrangement.swaps.get(i) ?? i];
      const angle = motion.angle * PRESET.angle;
      const scale = 1 + motion.scale * PRESET.size;
      const radians = Math.abs(angle) * Math.PI / 180;
      const halfWidth = (piece.width * Math.cos(radians) + CAP_BOX * Math.sin(radians)) * scale / 2;
      const halfHeight = (piece.width * Math.sin(radians) + CAP_BOX * Math.cos(radians)) * scale / 2;
      const x = clamp(
        motion.x * PRESET.x + target.cx - piece.cx,
        inset + halfWidth - piece.cx,
        stageBox.width / fontSize - inset - halfWidth - piece.cx,
      );
      const y = clamp(
        (motion.y - (piece.wordIndex ? .2 : .95)) * PRESET.y + target.cy - piece.cy,
        Math.min(0, top + halfHeight - piece.cy),
        PRESET.guard ? Math.max(0, bottom - halfHeight - piece.cy) : Infinity,
      );
      return {
        ...piece, x, y, angle, scale, bottom,
        start: PRESET.start + motion.rank * spread,
        end: end - (1 - motion.rank) * spread,
      };
    });
  }

  let pieces = measure();
  return {
    measure() { pieces = measure(); },
    draw(progress: number) {
      heading.toggleAttribute('data-scrambled', progress < end);
      if (progress >= end) return;
      for (const piece of pieces) {
        const travel = clamp((progress - piece.start) / (piece.end - piece.start));
        const loose = 1 - travel * travel * (3 - 2 * travel);
        const angle = piece.angle * loose;
        const scale = 1 + (piece.scale - 1) * loose;
        const radians = Math.abs(angle) * Math.PI / 180;
        const bottomOffset = (
          piece.width * Math.sin(radians) + CAP_BOX * Math.cos(radians)
        ) * scale / 2;
        const y = PRESET.guard ? Math.min(piece.y * loose, piece.bottom - piece.cy - bottomOffset) : piece.y * loose;
        piece.element.style.transform = loose ? `translate(${piece.x * loose}em, ${y}em) rotate(${angle}deg) scale(${scale})` : '';
      }
    },
    clear() { heading.removeAttribute('data-scrambled'); },
  };
}
