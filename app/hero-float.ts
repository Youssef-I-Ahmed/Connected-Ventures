// Idle motion for the loose hero pieces, the building panels and the headline alike.
// It fades out with each piece as the scroll brings it home.
type FloatMotion = {
  amount: number; // travel, 0 to 1
  speed: number;  // 1 is a calm five second cycle
  tilt: number;   // rotation, 0 to 1
};

export const FLOAT: {building: FloatMotion; text: FloatMotion; mouse: number} = {
  building: {amount: .65, speed: .4, tilt: .2},
  text: {amount: .65, speed: .4, tilt: .1},
  mouse: 1.05, // how far the pieces back away from the pointer
};

const MAX_TILT = 14; // degrees
const REPEL_RADIUS = .11; // in stage widths
const {sin, hypot, exp} = Math;

/** Where a piece rests, in stage widths. */
export type FloatBody = {x: number; y: number};
export type Pointer = {x: number; y: number; strength: number};

/** Offsets for one group of pieces. x and y are in units of the group's full travel. */
export function createFloat(motion: FloatMotion, count: number) {
  let time = 0;
  const offsets = Array.from({length: count}, () => ({x: 0, y: 0, angle: 0}));
  return {
    offsets,
    step(seconds: number, bodies: FloatBody[], pointer: Pointer) {
      time += seconds * motion.speed * 1.25;
      const follow = 1 - exp(-seconds * 5); // eases in from rest, and softens the pointer
      offsets.forEach((offset, index) => {
        const own = index * 2.4; // the golden angle keeps neighbours out of step
        const awayX = bodies[index].x - pointer.x, awayY = bodies[index].y - pointer.y;
        const distance = hypot(awayX, awayY) || 1e-6;
        const push = pointer.strength * exp(-((distance / REPEL_RADIUS) ** 2));
        const x = .35 * sin(time * .61 + own * 1.7) * motion.amount + awayX / distance * push;
        const y = sin(time + own) * motion.amount + awayY / distance * push;
        const angle = sin(time * .79 + own + 1) * motion.tilt * MAX_TILT + (awayX < 0 ? -1 : 1) * push * 6;
        offset.x += (x - offset.x) * follow;
        offset.y += (y - offset.y) * follow;
        offset.angle += (angle - offset.angle) * follow;
      });
    },
  };
}
