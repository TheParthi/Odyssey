import { LIGHT, css, dot, mix, norm, type Palette, type Rgb, type Vec } from './Stage3D.js';
import { THING_SIZE, drawThing, type ThingKind } from './things.js';

/**
 * Real things, drawn solid: the phone in a customer's hand, a load balancer, a rack of servers,
 * a database. A learner who has never seen a block diagram still knows what these are.
 * Drawn by this file from boxes, plates and drums, so there is no picture to load or to license.
 */
export type PropKind = 'asking' | 'answered' | 'balancer' | 'server' | 'database' | 'cache' | 'queue' | 'disk' | 'gateway' | 'globe' | 'lock' | 'search' | 'worker' | 'screen' | ThingKind;

/** How wide and deep each thing stands, for one standing 1.5 high. */
export const PROP_HEIGHT = 1.5;
export const PROP_SIZE: Readonly<Record<PropKind, { readonly w: number; readonly d: number }>> = {
  asking: { w: 0.95, d: 0.16 },
  answered: { w: 0.95, d: 0.16 },
  balancer: { w: 1.9, d: 0.62 },
  gateway: { w: 1.7, d: 0.5 },
  server: { w: 1.35, d: 0.7 },
  database: { w: 1.5, d: 0.8 },
  cache: { w: 1.5, d: 0.8 },
  queue: { w: 1.9, d: 0.62 },
  disk: { w: 1.5, d: 0.7 },
  globe: { w: 1.5, d: 0.2 },
  lock: { w: 1.25, d: 0.4 },
  search: { w: 1.5, d: 0.2 },
  worker: { w: 1.5, d: 0.3 },
  screen: { w: 1.9, d: 0.16 },
  ...THING_SIZE,
};

/** Which real thing a part is, read from its name. Any part that runs is, at the least, a computer. */
export function propOf(name: string): PropKind {
  const n = name.toLowerCase();
  if (/balancer|\blb\b|gateway|proxy|router/.test(n)) return 'balancer';
  if (/cache|redis|memcache/.test(n)) return 'cache';
  if (/database|\bdb\b|-db\b|\bdb-|replica|primary|postgres|mysql/.test(n)) return 'database';
  if (/queue|broker|kafka/.test(n)) return 'queue';
  if (/storage|disk|bucket|\bblob/.test(n)) return 'disk';
  return 'server';
}

/** One plain line on what the thing is for. Nothing for a plain computer whose job its name does not tell. */
export const PROP_JOB: Readonly<Partial<Record<PropKind, string>>> = {
  balancer: 'It stands at the front and passes each request on.',
  database: 'It keeps the saved data.',
  cache: 'It keeps copies of data that is asked for often.',
  queue: 'It keeps jobs in line until someone takes them.',
  disk: 'It keeps files.',
};

export interface Kit {
  readonly ctx: CanvasRenderingContext2D;
  readonly palette: Palette;
  readonly eye: Vec;
  project(p: Vec): { x: number; y: number; depth: number };
  poly(points: ReadonlyArray<Vec>, fill: string, stroke?: string): void;
  box(cx: number, y0: number, y1: number, cz: number, w: number, d: number, color: Rgb, alpha: number): void;
}
export interface Stand {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly alpha: number;
  /** The colour of the step's meaning, or null when the thing is at rest. */
  readonly tint: Rgb | null;
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

/** An upright drum: its lit side, then its lid. */
function drum(k: Kit, x: number, y0: number, y1: number, z: number, r: number, rz: number, color: Rgb): void {
  const N = 40;
  const ring = (i: number, y: number): Vec => [x + Math.cos((i / N) * Math.PI * 2) * r, y, z + Math.sin((i / N) * Math.PI * 2) * rz];
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    const n = norm([Math.cos(a) / r, 0, Math.sin(a) / rz]);
    const c: Vec = [x + Math.cos(a) * r, (y0 + y1) / 2, z + Math.sin(a) * rz];
    if (dot(n, [k.eye[0] - c[0], k.eye[1] - c[1], k.eye[2] - c[2]]) <= 0) continue;
    const lit = css(mix(BLACK, color, 0.5 + 0.62 * Math.max(0, dot(n, LIGHT))));
    k.poly([ring(i, y0), ring(i + 1, y0), ring(i + 1, y1), ring(i, y1)], lit, lit);
  }
  k.poly(Array.from({ length: N }, (_, i) => ring(i, y1)), css(mix(color, WHITE, 0.16)), css(mix(color, WHITE, 0.4)));
}

export function drawProp(k: Kit, kind: PropKind, s: Stand): void {
  if (s.h < 0.05 || s.alpha <= 0.01) return;
  const P = k.palette;
  const dye = (c: Rgb, by = 0.42): Rgb => (s.tint === null ? c : mix(c, s.tint, by));
  const metal = dye(P.dark ? [112, 116, 124] : [132, 137, 146]);
  const shell = dye(P.dark ? [66, 69, 76] : [84, 88, 96], 0.3);
  const face: Rgb = [24, 25, 28];
  const lamp = s.tint ?? P.swap;
  const front = s.z + s.d / 2;
  const at = (u: number) => s.x - s.w / 2 + u * s.w;
  const up = (v: number) => s.y + v * s.h;
  /** A flat panel on the front: from the left and the foot, as shares of the whole. */
  const plate = (u0: number, v0: number, u1: number, v1: number, c: Rgb, a = 1, z = front + 0.012): void =>
    k.poly([[at(u0), up(v0), z], [at(u1), up(v0), z], [at(u1), up(v1), z], [at(u0), up(v1), z]], css(c, a));
  const line = (pts: ReadonlyArray<readonly [number, number]>, c: Rgb, thick: number): void => {
    const g = k.ctx;
    g.beginPath();
    pts.forEach(([u, v], i) => {
      const q = k.project([at(u), up(v), front + 0.02]);
      if (i === 0) g.moveTo(q.x, q.y);
      else g.lineTo(q.x, q.y);
    });
    const [a, b] = [k.project([at(0), up(0), front]), k.project([at(1), up(0), front])];
    g.lineWidth = Math.max(1, (b.x - a.x) * thick);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = css(c);
    g.stroke();
  };

  k.ctx.save();
  k.ctx.globalAlpha = s.alpha;
  switch (kind) {
    case 'asking':
    case 'answered': {
      k.box(s.x, s.y, up(1), s.z, s.w, s.d, dye([48, 50, 56]), s.alpha);
      plate(0.07, 0.05, 0.93, 0.95, [238, 236, 228]);
      plate(0.38, 0.9, 0.62, 0.925, face);
      if (kind === 'asking') {
        // A shop's page: a picture, two lines, and the button that sends the request.
        plate(0.16, 0.56, 0.84, 0.84, [196, 193, 183]);
        plate(0.16, 0.45, 0.84, 0.49, [150, 148, 140]);
        plate(0.16, 0.36, 0.62, 0.4, [176, 173, 164]);
        plate(0.16, 0.13, 0.84, 0.27, P.swap);
      } else line([[0.27, 0.5], [0.44, 0.38], [0.75, 0.64]], [38, 120, 84], 0.11);
      break;
    }
    case 'server': {
      // A rack: each unit has drive bays, a vent and a lamp.
      k.box(s.x, s.y, up(1), s.z, s.w, s.d, shell, s.alpha);
      plate(0.06, 0.04, 0.94, 0.96, face);
      for (let i = 0; i < 4; i++) {
        const v = 0.065 + i * 0.222;
        plate(0.1, v, 0.9, v + 0.195, metal);
        for (let b = 0; b < 4; b++) plate(0.14 + b * 0.115, v + 0.04, 0.235 + b * 0.115, v + 0.155, face, 0.8);
        plate(0.64, v + 0.11, 0.76, v + 0.135, face, 0.6);
        plate(0.64, v + 0.06, 0.76, v + 0.085, face, 0.6);
        plate(0.81, v + 0.075, 0.86, v + 0.12, lamp);
      }
      break;
    }
    case 'balancer': {
      // A network box with its row of sockets, under the sign for "one way in, several ways out".
      const top = 0.46;
      k.box(s.x, s.y, up(top), s.z, s.w, s.d, shell, s.alpha);
      plate(0.04, 0.05, 0.96, top - 0.05, face);
      for (let i = 0; i < 8; i++) {
        plate(0.08 + i * 0.094, 0.11, 0.15 + i * 0.094, 0.24, metal);
        plate(0.095 + i * 0.094, 0.31, 0.125 + i * 0.094, 0.35, lamp);
      }
      plate(0.87, 0.12, 0.92, 0.34, metal);
      const ink = s.tint ?? P.text;
      line([[0.16, 0.76], [0.46, 0.76]], ink, 0.035);
      for (const v of [0.96, 0.76, 0.56]) {
        line([[0.46, 0.76], [0.6, v], [0.82, v]], ink, 0.035);
        line([[0.76, v + 0.05], [0.83, v], [0.76, v - 0.05]], ink, 0.035);
      }
      break;
    }
    case 'database':
    case 'cache': {
      const r = s.w / 2;
      const c = kind === 'cache' ? dye([176, 150, 96]) : metal;
      for (let i = 0; i < 3; i++) drum(k, s.x, up(i / 3 + 0.015), up((i + 1) / 3 - 0.045), s.z, r, Math.min(r, s.d * 0.72), c);
      for (let i = 0; i < 3; i++) {
        const q = k.project([s.x + r * 0.42, up(i / 3 + 0.14), s.z + Math.min(r, s.d * 0.72) * 0.92]);
        const e = k.project([s.x + r * 0.5, up(i / 3 + 0.14), s.z + Math.min(r, s.d * 0.72) * 0.92]);
        k.ctx.beginPath();
        k.ctx.arc(q.x, q.y, Math.max(1, Math.abs(e.x - q.x)), 0, Math.PI * 2);
        k.ctx.fillStyle = css(lamp);
        k.ctx.fill();
      }
      break;
    }
    case 'queue': {
      // Parcels waiting on a belt.
      k.box(s.x, s.y, up(0.26), s.z, s.w, s.d, shell, s.alpha);
      for (let i = 0; i < 3; i++) k.box(at(0.19 + i * 0.31), up(0.26), up(0.72), s.z, s.w * 0.24, s.d * 0.7, dye([178, 146, 100]), s.alpha);
      break;
    }
    case 'disk': {
      k.box(s.x, s.y, up(0.8), s.z, s.w, s.d, metal, s.alpha);
      for (let i = 0; i < 3; i++) {
        plate(0.07, 0.06 + i * 0.25, 0.93, 0.27 + i * 0.25, face);
        plate(0.4, 0.14 + i * 0.25, 0.6, 0.19 + i * 0.25, metal);
      }
      break;
    }
    case 'gateway': {
      // A doorway with its barrier: every request stops here first.
      const post = s.w * 0.17;
      k.box(at(0.085), s.y, up(1), s.z, post, s.d, shell, s.alpha);
      k.box(s.x, up(0.82), up(1), s.z, s.w * 0.66, s.d, shell, s.alpha);
      k.box(at(0.915), s.y, up(1), s.z, post, s.d, shell, s.alpha);
      line([[0.17, 0.36], [0.83, 0.36]], lamp, 0.075);
      plate(0.05, 0.62, 0.12, 0.7, lamp);
      break;
    }
    case 'globe': {
      const ring = (ru: number): Array<readonly [number, number]> => Array.from({ length: 41 }, (_, i) => [0.5 + Math.cos((i / 40) * Math.PI * 2) * ru, 0.5 + Math.sin((i / 40) * Math.PI * 2) * 0.46] as const);
      k.poly(ring(0.46).map(([u, v]): Vec => [at(u), up(v), front]), css(metal));
      const ink: Rgb = face;
      line(ring(0.46), ink, 0.03);
      line(ring(0.2), ink, 0.02);
      line([[0.04, 0.5], [0.96, 0.5]], ink, 0.02);
      line([[0.12, 0.74], [0.88, 0.74]], ink, 0.02);
      line([[0.12, 0.26], [0.88, 0.26]], ink, 0.02);
      for (const [u, v] of [[0.3, 0.74], [0.7, 0.5], [0.4, 0.26]] as const) plate(u - 0.05, v - 0.05, u + 0.05, v + 0.05, lamp, 1, front + 0.03);
      break;
    }
    case 'lock': {
      line(Array.from({ length: 21 }, (_, i) => [0.5 - Math.cos((i / 20) * Math.PI) * 0.26, 0.68 + Math.sin((i / 20) * Math.PI) * 0.26] as const), metal, 0.11);
      line([[0.24, 0.55], [0.24, 0.68]], metal, 0.11);
      line([[0.76, 0.55], [0.76, 0.68]], metal, 0.11);
      k.box(s.x, s.y, up(0.58), s.z, s.w, s.d, shell, s.alpha);
      plate(0.44, 0.17, 0.56, 0.4, lamp);
      break;
    }
    case 'search': {
      const ring = Array.from({ length: 41 }, (_, i) => [0.42 + Math.cos((i / 40) * Math.PI * 2) * 0.32, 0.62 + Math.sin((i / 40) * Math.PI * 2) * 0.32] as const);
      k.poly(ring.map(([u, v]): Vec => [at(u), up(v), front]), css(P.dark ? [52, 55, 62] : [226, 229, 234]));
      line([[0.64, 0.38], [0.92, 0.08]], metal, 0.14);
      line(ring, metal, 0.09);
      line([[0.28, 0.68], [0.56, 0.68]], lamp, 0.045);
      line([[0.28, 0.56], [0.48, 0.56]], P.dark ? [200, 200, 196] : face, 0.045);
      break;
    }
    case 'worker': {
      // A gear: work being done behind the scenes.
      const teeth = 8;
      const rim: Array<readonly [number, number]> = [];
      for (let i = 0; i < teeth * 4; i++) {
        const a = (i / (teeth * 4)) * Math.PI * 2;
        const rr = i % 4 < 2 ? 0.48 : 0.36;
        rim.push([0.5 + Math.cos(a) * rr, 0.5 + Math.sin(a) * rr]);
      }
      const solid = (z: number): Vec[] => rim.map(([u, v]): Vec => [at(u), up(v), z]);
      k.poly(solid(s.z - s.d / 2), css(shell));
      k.poly(solid(front), css(metal), css(mix(metal, WHITE, 0.3)));
      const hub = Array.from({ length: 30 }, (_, i): Vec => [at(0.5 + Math.cos((i / 30) * Math.PI * 2) * 0.15), up(0.5 + Math.sin((i / 30) * Math.PI * 2) * 0.15), front + 0.01]);
      k.poly(hub, css(lamp));
      break;
    }
    case 'screen': {
      // A monitor with a live line on it.
      k.box(s.x, s.y, up(0.07), s.z, s.w * 0.42, 0.4, shell, s.alpha);
      k.box(s.x, up(0.07), up(0.22), s.z, s.w * 0.1, s.d, shell, s.alpha);
      k.box(s.x, up(0.22), up(1), s.z, s.w, s.d, shell, s.alpha);
      plate(0.05, 0.28, 0.95, 0.94, face);
      line([[0.1, 0.5], [0.3, 0.5], [0.38, 0.78], [0.5, 0.36], [0.6, 0.58], [0.9, 0.58]], lamp, 0.035);
      break;
    }
    default:
      drawThing({ k, s, P, dye, metal, shell, face, lamp, front, at, up, plate, line }, kind);
  }
  k.ctx.restore();
}
