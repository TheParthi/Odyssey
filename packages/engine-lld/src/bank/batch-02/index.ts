import type { LldProblem } from '../types.js';
import { l09 } from './l09-parking-lot.js';
import { l10 } from './l10-elevator-system.js';
import { l11 } from './l11-atm.js';
import { l12 } from './l12-movie-ticket-booking.js';
import { l13 } from './l13-hotel-reservation.js';
import { l14 } from './l14-food-ordering-system.js';
import { l15 } from './l15-splitwise.js';
import { l16 } from './l16-chess.js';
import l09src from './l09-parking-lot.ts?raw';
import l10src from './l10-elevator-system.ts?raw';
import l11src from './l11-atm.ts?raw';
import l12src from './l12-movie-ticket-booking.ts?raw';
import l13src from './l13-hotel-reservation.ts?raw';
import l14src from './l14-food-ordering-system.ts?raw';
import l15src from './l15-splitwise.ts?raw';
import l16src from './l16-chess.ts?raw';

export const LLD_BATCH_02: ReadonlyArray<LldProblem<never, never>> = [
  l09 as unknown as LldProblem<never, never>,
  l10 as unknown as LldProblem<never, never>,
  l11 as unknown as LldProblem<never, never>,
  l12 as unknown as LldProblem<never, never>,
  l13 as unknown as LldProblem<never, never>,
  l14 as unknown as LldProblem<never, never>,
  l15 as unknown as LldProblem<never, never>,
  l16 as unknown as LldProblem<never, never>,
];

export const LLD_SOURCE_TEXT_02: Readonly<Record<string, string>> = {
  'lld-09': l09src,
  'lld-10': l10src,
  'lld-11': l11src,
  'lld-12': l12src,
  'lld-13': l13src,
  'lld-14': l14src,
  'lld-15': l15src,
  'lld-16': l16src,
};
