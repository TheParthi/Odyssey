import { css, mix, type Palette, type Rgb, type Vec } from './Stage3D.js';
import type { Kit, Stand } from './props.js';

/**
 * The everyday things a Low-Level Design is about: an account book, a wallet, a ticket, a car.
 * Which one a class is drawn as is read from its name. Drawn here from plates and boxes, like the
 * parts of a system in `props.ts`.
 */
export type ThingKind = 'person' | 'book' | 'rules' | 'wallet' | 'box' | 'ticket' | 'car' | 'bell' | 'building' | 'machine' | 'board' | 'dice' | 'clock' | 'light' | 'seat' | 'desk' | 'music' | 'cup' | 'folder' | 'piece';

export const THING_SIZE: Readonly<Record<ThingKind, { readonly w: number; readonly d: number }>> = {
  person: { w: 1.2, d: 0.3 },
  book: { w: 1.75, d: 0.4 },
  rules: { w: 1.2, d: 0.14 },
  wallet: { w: 1.7, d: 0.34 },
  box: { w: 1.5, d: 0.9 },
  ticket: { w: 1.9, d: 0.1 },
  car: { w: 2.1, d: 0.7 },
  bell: { w: 1.35, d: 0.3 },
  building: { w: 1.7, d: 0.7 },
  machine: { w: 1.25, d: 0.7 },
  board: { w: 1.5, d: 0.14 },
  dice: { w: 1.4, d: 1 },
  clock: { w: 1.5, d: 0.2 },
  light: { w: 0.75, d: 0.4 },
  seat: { w: 1.2, d: 0.7 },
  desk: { w: 2, d: 0.7 },
  music: { w: 1.3, d: 0.2 },
  cup: { w: 1.4, d: 0.3 },
  folder: { w: 1.8, d: 0.3 },
  piece: { w: 0.95, d: 0.3 },
};

/** Tried in order: what a class *does* (a rule, a notifier) says more than what it is about. */
const NAMED: ReadonlyArray<readonly [RegExp, ThingKind]> = [
  [/\b(state|controller)\b/, 'light'],
  [/\b(service|system|manager|office|processor)$/, 'desk'],
  [/\b(dispatcher|selector|notifier|alert|channel|notification|broker|topic)\b/, 'bell'],
  [/\b(dice)\b/, 'dice'],
  [/\b(policy|rule|rules|check|limit|tier|fee|pricing|rate|card rate|proration|retries|strategy|spec|audience|filter|split|off|discount|plan|first|fare|nearest|least|fit|window|bucket|backoff|refund|discipline|executor|simplifier|formatter|approval|required|reimbursable|coupon|factory|template|only|connections|all|deps ok|any dep failed|load|snipe|extra shot|decision)\b/, 'rules'],
  [/\b(service|system|manager|office|engine|processor|desk|registrar|house|scheduler|network|forum|app|brokerage|limiter)\b/, 'desk'],
  [/\b(machine|atm|dispenser|elevator)\b/, 'machine'],
  [/\b(ledger|catalog|book|directory|log|history|menu|commentary|registry|sheet|graph|statement|definition|appender|logger|feed|tracker|counter|list|waitlist)\b/, 'book'],
  [/\b(wallet|purse|account|bank|card|cards|payment|cash|gateway)\b/, 'wallet'],
  [/\b(hotel|library|restaurant|parking lot|building|level|room|shop|garage|cinema)\b/, 'building'],
  [/\b(pawn|rook|knight|bishop|queen|king|piece)\b/, 'piece'],
  [/\b(board|game)\b/, 'board'],
  [/\b(car|vehicle|trip|driver|spot|taxi|bike)\b/, 'car'],
  [/\b(drink|ingredient|coffee|sugar|milk)\b/, 'cup'],
  [/\b(track|playlist|player|song)\b/, 'music'],
  [/\b(member|user|employee|student|customer|worker|batter|bowler|recipient|profile|bot|team|person|guest|patient|doctor)\b/, 'person'],
  [/\b(seat|seats|show|flight)\b/, 'seat'],
  [/\b(time slot|timer|clock|calendar)\b/, 'clock'],
  [/\b(folder|file|storage|chunk store|version|topic)\b/, 'folder'],
  [/\b(inventory|slot|item|product|warehouse|stock|shipment|store|cart|box|cache|order|basket)\b/, 'box'],
];

export const wordsOf = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/_/g, ' ').trim();
/** `WalletService` as `Wallet service`. */
export const plainName = (name: string): string => {
  const w = wordsOf(name).split(' ');
  return w.map((x, i) => (i === 0 ? x.charAt(0).toUpperCase() + x.slice(1) : /^[A-Z]{2,}$/.test(x) ? x : x.toLowerCase())).join(' ');
};

export function thingOf(cls: string): ThingKind {
  const n = wordsOf(cls).toLowerCase();
  return NAMED.find(([re]) => re.test(n))?.[1] ?? 'ticket';
}

/** What such a thing is for, in one plain line. */
export const THING_JOB: Readonly<Record<ThingKind, string>> = {
  person: 'It stands for one person, and remembers their details.',
  book: 'Think of a notebook: it keeps the records, and is asked when someone needs to know.',
  rules: 'Think of a page of rules: it is asked a question and gives a decision.',
  wallet: 'It looks after money for someone.',
  box: 'It keeps things, and knows how many are left.',
  ticket: 'It is one record: a slip with its details written on it.',
  car: 'It stands for something on the road, and knows its own details.',
  bell: 'It lets someone know when something happens.',
  building: 'It stands for a place, and knows what is in it.',
  machine: 'It is the machine people use. It takes what they ask and works with its parts.',
  board: 'It knows where the pieces are and what may move.',
  dice: 'It gives the next number.',
  clock: 'It knows the times.',
  light: 'It stands for the stage things are in now, and decides what comes next.',
  seat: 'It knows which places are free and which are taken.',
  desk: 'Think of the front desk: requests come here, and it asks the others for help.',
  music: 'It knows what is played.',
  cup: 'It knows what goes into the drink.',
  folder: 'It keeps files.',
  piece: 'It is one piece on the board, and knows how it may move.',
};

export interface Tools {
  readonly k: Kit;
  readonly s: Stand;
  readonly P: Palette;
  readonly dye: (c: Rgb, by?: number) => Rgb;
  readonly metal: Rgb;
  readonly shell: Rgb;
  readonly face: Rgb;
  readonly lamp: Rgb;
  readonly front: number;
  readonly at: (u: number) => number;
  readonly up: (v: number) => number;
  readonly plate: (u0: number, v0: number, u1: number, v1: number, c: Rgb, a?: number, z?: number) => void;
  readonly line: (pts: ReadonlyArray<readonly [number, number]>, c: Rgb, thick: number) => void;
}

const PAPER: Rgb = [238, 236, 228];
const INK: Rgb = [112, 110, 104];
const LEATHER: Rgb = [140, 94, 58];
const CARD: Rgb = [188, 152, 104];

export function drawThing(t: Tools, kind: ThingKind): void {
  const { k, s, P, dye, metal, shell, face, lamp, front, at, up, plate, line } = t;
  const round = (cu: number, cv: number, ru: number, rv: number, from = 0, to = Math.PI * 2): Array<readonly [number, number]> => Array.from({ length: 33 }, (_, i) => [cu + Math.cos(from + (i / 32) * (to - from)) * ru, cv + Math.sin(from + (i / 32) * (to - from)) * rv] as const);
  const shape = (pts: ReadonlyArray<readonly [number, number]>, c: Rgb, z = front + 0.012) => k.poly(pts.map(([u, v]): Vec => [at(u), up(v), z]), css(c));
  /** A flat shape with thickness: its back, then its face. */
  const solid = (pts: ReadonlyArray<readonly [number, number]>, c: Rgb) => {
    for (let i = 0; i < 4; i++) shape(pts, mix(c, [0, 0, 0], 0.45), front - s.d + (i * s.d) / 4);
    shape(pts, c);
  };
  /** Round things are drawn as wide as they are tall. */
  const eq = s.h / s.w;
  switch (kind) {
    case 'person':
      solid([[0.08, 0], ...round(0.5, 0.2, 0.42, 0.34, Math.PI, 0), [0.92, 0]], dye([96, 112, 134]));
      solid(round(0.5, 0.76, 0.23 * eq, 0.23), dye([214, 178, 146]));
      break;
    case 'book': {
      // An open book, with lines of writing on both pages.
      k.box(s.x, s.y, up(0.9), s.z, s.w, s.d * 0.5, dye(LEATHER), s.alpha);
      plate(0.04, 0.06, 0.495, 0.96, dye(PAPER, 0.2));
      plate(0.505, 0.06, 0.96, 0.96, dye(PAPER, 0.2));
      for (let i = 0; i < 5; i++) {
        const v = 0.78 - i * 0.145;
        plate(0.1, v, i % 2 === 0 ? 0.42 : 0.36, v + 0.035, INK, 1, front + 0.02);
        plate(0.57, v, 0.76, v + 0.035, INK, 1, front + 0.02);
        plate(0.82, v, 0.9, v + 0.035, i === 1 ? lamp : INK, 1, front + 0.02);
      }
      plate(0.488, 0.04, 0.512, 0.96, dye(LEATHER), 1, front + 0.022);
      break;
    }
    case 'rules':
      // A clipboard: some lines ticked, one crossed.
      k.box(s.x, s.y, up(0.94), s.z, s.w, s.d, dye(LEATHER), s.alpha);
      plate(0.08, 0.05, 0.92, 0.87, dye(PAPER, 0.2));
      plate(0.32, 0.84, 0.68, 0.99, metal, 1, front + 0.02);
      for (const [i, v] of [0.68, 0.44, 0.2].entries()) {
        if (i < 2) line([[0.17, v], [0.22, v - 0.05], [0.32, v + 0.06]], [38, 120, 84], 0.05);
        else {
          line([[0.18, v - 0.05], [0.31, v + 0.05]], [176, 62, 46], 0.05);
          line([[0.18, v + 0.05], [0.31, v - 0.05]], [176, 62, 46], 0.05);
        }
        plate(0.42, v - 0.02, 0.82, v + 0.025, INK, 1, front + 0.02);
      }
      break;
    case 'wallet':
      // Notes looking out of a leather wallet with a clasp.
      plate(0.12, 0.5, 0.84, 0.98, [132, 160, 120], 1, s.z - s.d * 0.2);
      plate(0.2, 0.5, 0.9, 0.9, [156, 182, 142], 1, s.z);
      k.box(s.x, s.y, up(0.74), s.z, s.w, s.d, dye(LEATHER), s.alpha);
      line([[0.04, 0.06], [0.96, 0.06], [0.96, 0.67], [0.04, 0.67], [0.04, 0.06]], mix(dye(LEATHER), [255, 255, 255], 0.3), 0.012);
      k.box(at(0.86), up(0.27), up(0.49), front, s.w * 0.28, 0.1, dye(mix(LEATHER, [0, 0, 0], 0.3)), s.alpha);
      shape(round(0.84, 0.38, 0.045, 0.045 / eq), lamp, front + 0.09);
      break;
    case 'box':
      k.box(s.x, s.y, up(0.86), s.z, s.w, s.d, dye(CARD), s.alpha);
      plate(0.42, 0, 0.58, 0.86, mix(dye(CARD), [255, 255, 255], 0.35));
      plate(0.08, 0.1, 0.34, 0.32, dye(PAPER, 0.2));
      plate(0.12, 0.23, 0.3, 0.26, INK, 1, front + 0.02);
      plate(0.12, 0.16, 0.25, 0.19, INK, 1, front + 0.02);
      break;
    case 'ticket':
      // A slip with a stub, torn along the dots.
      k.box(s.x, up(0.12), up(0.88), s.z, s.w, s.d, dye(PAPER, 0.2), s.alpha);
      for (let i = 0; i < 7; i++) plate(0.69, 0.16 + i * 0.1, 0.705, 0.21 + i * 0.1, INK);
      plate(0.08, 0.66, 0.5, 0.76, lamp);
      for (const [v, u] of [[0.5, 0.6], [0.38, 0.52], [0.26, 0.58]] as const) plate(0.08, v, u, v + 0.045, INK);
      for (let i = 0; i < 6; i++) plate(0.76 + i * 0.03, 0.26, 0.775 + i * 0.03, 0.74, INK);
      break;
    case 'car':
      solid([[0.02, 0.2], [0.98, 0.2], [0.98, 0.46], [0.8, 0.52], [0.68, 0.84], [0.3, 0.84], [0.17, 0.52], [0.02, 0.46]], dye([168, 72, 56]));
      shape([[0.23, 0.53], [0.33, 0.76], [0.47, 0.76], [0.47, 0.53]], [190, 206, 214], front + 0.02);
      shape([[0.51, 0.53], [0.51, 0.76], [0.65, 0.76], [0.74, 0.53]], [190, 206, 214], front + 0.02);
      plate(0.92, 0.36, 0.98, 0.43, lamp, 1, front + 0.02);
      for (const u of [0.24, 0.76]) {
        shape(round(u, 0.18, 0.18 * eq, 0.18), face, front + 0.03);
        shape(round(u, 0.18, 0.08 * eq, 0.08), metal, front + 0.04);
      }
      break;
    case 'bell':
      solid(round(0.5, 0.1, 0.1, 0.1), metal);
      solid([[0.06, 0.16], [0.16, 0.3], [0.19, 0.6], ...round(0.5, 0.6, 0.31, 0.3, Math.PI, 0), [0.84, 0.3], [0.94, 0.16]], dye([206, 164, 70]));
      solid(round(0.5, 0.93, 0.06, 0.06), metal);
      break;
    case 'building':
      k.box(s.x, s.y, up(0.94), s.z, s.w, s.d, dye([150, 142, 130]), s.alpha);
      k.box(s.x, up(0.94), up(1), s.z, s.w * 1.06, s.d * 1.06, shell, s.alpha);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if (r > 0 || c === 0 || c === 3) plate(0.1 + c * 0.215, 0.12 + r * 0.27, 0.25 + c * 0.215, 0.31 + r * 0.27, (r + c) % 3 === 0 ? lamp : face);
      plate(0.36, 0, 0.64, 0.3, LEATHER);
      plate(0.49, 0, 0.51, 0.3, face, 1, front + 0.02);
      break;
    case 'machine':
      // A vending machine: goods behind glass, a keypad, a tray.
      k.box(s.x, s.y, up(1), s.z, s.w, s.d, dye([150, 74, 58]), s.alpha);
      plate(0.08, 0.3, 0.66, 0.93, face);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) plate(0.12 + c * 0.175, 0.36 + r * 0.19, 0.25 + c * 0.175, 0.48 + r * 0.19, ([[214, 170, 84], [150, 170, 120], [196, 188, 170]] as const)[(r + c) % 3]!, 1, front + 0.02);
      plate(0.74, 0.74, 0.92, 0.86, lamp);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) plate(0.75 + c * 0.095, 0.5 + r * 0.075, 0.82 + c * 0.095, 0.55 + r * 0.075, PAPER);
      plate(0.12, 0.08, 0.62, 0.22, face);
      break;
    case 'board':
      k.box(s.x, s.y, up(1), s.z, s.w, s.d, dye(LEATHER), s.alpha);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) plate(0.05 + c * 0.15, 0.05 + r * 0.15, 0.2 + c * 0.15, 0.2 + r * 0.15, (r + c) % 2 === 0 ? [92, 72, 56] : dye(PAPER, 0.2));
      shape(round(0.425, 0.425, 0.055, 0.055 / eq), face, front + 0.03);
      shape(round(0.725, 0.575, 0.055, 0.055 / eq), lamp, front + 0.03);
      break;
    case 'dice':
      k.box(s.x, s.y, up(0.92), s.z, s.w, s.d, dye(PAPER, 0.3), s.alpha);
      for (const [u, v] of [[0.24, 0.7], [0.76, 0.7], [0.5, 0.46], [0.24, 0.22], [0.76, 0.22]] as const) shape(round(u, v, 0.075, 0.075 / eq), face, front + 0.02);
      break;
    case 'clock':
      solid(round(0.5, 0.5, 0.48 * eq, 0.48), metal);
      shape(round(0.5, 0.5, 0.41 * eq, 0.41), dye(PAPER, 0.2), front + 0.02);
      line([[0.5, 0.78], [0.5, 0.5], [0.68, 0.4]], face, 0.045);
      break;
    case 'light':
      k.box(s.x, s.y, up(1), s.z, s.w, s.d, shell, s.alpha);
      for (const [v, c] of [[0.82, [196, 70, 52]], [0.5, [232, 182, 60]], [0.18, [70, 160, 108]]] as ReadonlyArray<readonly [number, Rgb]>) shape(round(0.5, v, 0.13 * eq, 0.13), c, front + 0.02);
      break;
    case 'seat':
      k.box(s.x, s.y, up(0.16), s.z, s.w * 0.3, s.d * 0.6, shell, s.alpha);
      k.box(s.x, up(0.3), up(1), s.z - s.d * 0.4, s.w * 0.8, s.d * 0.25, dye([158, 66, 52]), s.alpha);
      k.box(s.x, up(0.16), up(0.4), s.z, s.w * 0.8, s.d, dye([176, 78, 62]), s.alpha);
      k.box(at(0.05), up(0.16), up(0.58), s.z, s.w * 0.1, s.d, shell, s.alpha);
      k.box(at(0.95), up(0.16), up(0.58), s.z, s.w * 0.1, s.d, shell, s.alpha);
      break;
    case 'desk':
      // A service desk, with the person who works behind it and a bell on top.
      shape([[0.24, 0.5], ...round(0.46, 0.54, 0.22, 0.2, Math.PI, 0), [0.68, 0.5]], dye([96, 112, 134]), s.z - s.d * 0.3);
      shape(round(0.46, 0.84, 0.15 * eq, 0.15), dye([214, 178, 146]), s.z - s.d * 0.28);
      k.box(s.x, s.y, up(0.5), s.z, s.w * 0.94, s.d, dye([148, 110, 76]), s.alpha);
      k.box(s.x, up(0.5), up(0.57), s.z, s.w, s.d * 1.08, dye([186, 146, 104]), s.alpha);
      for (let i = 0; i < 4; i++) plate(0.07 + i * 0.22, 0.06, 0.25 + i * 0.22, 0.44, mix(dye([148, 110, 76]), [0, 0, 0], 0.22));
      shape(round(0.85, 0.57, 0.075, 0.1, Math.PI, 0), lamp, front + 0.04);
      break;
    case 'music':
      line([[0.3, 0.22], [0.3, 0.88], [0.8, 0.98], [0.8, 0.34]], metal, 0.075);
      solid(round(0.2, 0.18, 0.17 * eq, 0.14), metal);
      solid(round(0.7, 0.3, 0.17 * eq, 0.14), metal);
      break;
    case 'cup':
      line(round(0.76, 0.42, 0.17, 0.2, -Math.PI / 2, Math.PI / 2), dye(PAPER, 0.3), 0.06);
      solid([[0.16, 0.06], [0.64, 0.06], [0.76, 0.72], [0.04, 0.72]], dye(PAPER, 0.3));
      shape([[0.055, 0.64], [0.745, 0.64], [0.76, 0.72], [0.04, 0.72]], [104, 70, 46], front + 0.02);
      for (const u of [0.26, 0.5]) line([[u, 0.8], [u + 0.05, 0.87], [u, 0.93], [u + 0.04, 0.99]], P.muted, 0.02);
      break;
    case 'piece': {
      const ivory = dye([226, 216, 196], 0.3);
      solid([[0.3, 0.18], [0.7, 0.18], [0.58, 0.66], [0.42, 0.66]], ivory);
      solid([[0.08, 0], [0.92, 0], [0.86, 0.14], [0.7, 0.2], [0.3, 0.2], [0.14, 0.14]], ivory);
      solid([[0.26, 0.62], [0.74, 0.62], [0.74, 0.69], [0.26, 0.69]], ivory);
      solid(round(0.5, 0.82, 0.17 * eq, 0.17), ivory);
      break;
    }
    case 'folder':
      solid([[0.02, 0.04], [0.98, 0.04], [0.98, 0.82], [0.46, 0.82], [0.4, 0.94], [0.06, 0.94], [0.02, 0.88]], dye([196, 154, 78]));
      plate(0.02, 0.04, 0.98, 0.7, mix(dye([196, 154, 78]), [255, 255, 255], 0.16), 1, front + 0.02);
      break;
  }
}
