import type { LldProblem } from '../types.js';
import { l35 } from './l35-stack-overflow.js';
import { l36 } from './l36-traffic-signal-control-system.js';
import { l37 } from './l37-coffee-vending-machine.js';
import { l38 } from './l38-task-management-system.js';
import { l39 } from './l39-linkedin.js';
import { l40 } from './l40-lru-cache.js';
import { l41 } from './l41-tic-tac-toe-game.js';
import l35src from './l35-stack-overflow.ts?raw';
import l36src from './l36-traffic-signal-control-system.ts?raw';
import l37src from './l37-coffee-vending-machine.ts?raw';
import l38src from './l38-task-management-system.ts?raw';
import l39src from './l39-linkedin.ts?raw';
import l40src from './l40-lru-cache.ts?raw';
import l41src from './l41-tic-tac-toe-game.ts?raw';

export const LLD_BATCH_05: ReadonlyArray<LldProblem<never, never>> = [
  l35 as unknown as LldProblem<never, never>,
  l36 as unknown as LldProblem<never, never>,
  l37 as unknown as LldProblem<never, never>,
  l38 as unknown as LldProblem<never, never>,
  l39 as unknown as LldProblem<never, never>,
  l40 as unknown as LldProblem<never, never>,
  l41 as unknown as LldProblem<never, never>,
];

export const LLD_SOURCE_TEXT_05: Readonly<Record<string, string>> = {
  'lld-35': l35src,
  'lld-36': l36src,
  'lld-37': l37src,
  'lld-38': l38src,
  'lld-39': l39src,
  'lld-40': l40src,
  'lld-41': l41src,
};
