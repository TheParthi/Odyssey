import type { LldProblem } from '../types.js';
import { l17 } from './l17-snake-and-ladder.js';
import { l18 } from './l18-car-rental-system.js';
import { l19 } from './l19-meeting-room-booking.js';
import { l20 } from './l20-rate-limiter.js';
import { l21 } from './l21-payment-processing.js';
import { l22 } from './l22-inventory-management.js';
import { l23 } from './l23-ride-booking.js';
import { l24 } from './l24-airline-reservation.js';
import l17src from './l17-snake-and-ladder.ts?raw';
import l18src from './l18-car-rental-system.ts?raw';
import l19src from './l19-meeting-room-booking.ts?raw';
import l20src from './l20-rate-limiter.ts?raw';
import l21src from './l21-payment-processing.ts?raw';
import l22src from './l22-inventory-management.ts?raw';
import l23src from './l23-ride-booking.ts?raw';
import l24src from './l24-airline-reservation.ts?raw';

export const LLD_BATCH_03: ReadonlyArray<LldProblem<never, never>> = [
  l17 as unknown as LldProblem<never, never>,
  l18 as unknown as LldProblem<never, never>,
  l19 as unknown as LldProblem<never, never>,
  l20 as unknown as LldProblem<never, never>,
  l21 as unknown as LldProblem<never, never>,
  l22 as unknown as LldProblem<never, never>,
  l23 as unknown as LldProblem<never, never>,
  l24 as unknown as LldProblem<never, never>,
];

export const LLD_SOURCE_TEXT_03: Readonly<Record<string, string>> = {
  'lld-17': l17src,
  'lld-18': l18src,
  'lld-19': l19src,
  'lld-20': l20src,
  'lld-21': l21src,
  'lld-22': l22src,
  'lld-23': l23src,
  'lld-24': l24src,
};
