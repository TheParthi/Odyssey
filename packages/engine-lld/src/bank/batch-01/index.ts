import type { LldProblem } from '../types.js';
import { l01 } from './l01-vending-machine.js';
import { l02 } from './l02-parking-ticket.js';
import { l03 } from './l03-library-book-management.js';
import { l04 } from './l04-shopping-cart.js';
import { l05 } from './l05-bank-account.js';
import { l06 } from './l06-employee-management.js';
import { l07 } from './l07-notification-system.js';
import { l08 } from './l08-logging-framework.js';
import l01src from './l01-vending-machine.ts?raw';
import l02src from './l02-parking-ticket.ts?raw';
import l03src from './l03-library-book-management.ts?raw';
import l04src from './l04-shopping-cart.ts?raw';
import l05src from './l05-bank-account.ts?raw';
import l06src from './l06-employee-management.ts?raw';
import l07src from './l07-notification-system.ts?raw';
import l08src from './l08-logging-framework.ts?raw';

export const LLD_BATCH_01: ReadonlyArray<LldProblem<never, never>> = [
  l01 as unknown as LldProblem<never, never>,
  l02 as unknown as LldProblem<never, never>,
  l03 as unknown as LldProblem<never, never>,
  l04 as unknown as LldProblem<never, never>,
  l05 as unknown as LldProblem<never, never>,
  l06 as unknown as LldProblem<never, never>,
  l07 as unknown as LldProblem<never, never>,
  l08 as unknown as LldProblem<never, never>,
];

export const LLD_SOURCE_TEXT_01: Readonly<Record<string, string>> = {
  'lld-01': l01src,
  'lld-02': l02src,
  'lld-03': l03src,
  'lld-04': l04src,
  'lld-05': l05src,
  'lld-06': l06src,
  'lld-07': l07src,
  'lld-08': l08src,
};
