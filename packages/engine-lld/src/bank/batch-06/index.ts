import type { LldProblem } from '../types.js';
import { l42 } from './l42-pub-sub-system.js';
import { l43 } from './l43-social-network-like-facebook.js';
import { l44 } from './l44-cricinfo.js';
import { l45 } from './l45-course-registration-system.js';
import { l46 } from './l46-online-stock-brokerage-system.js';
import { l47 } from './l47-music-streaming-service-like-spotify.js';
import l42src from './l42-pub-sub-system.ts?raw';
import l43src from './l43-social-network-like-facebook.ts?raw';
import l44src from './l44-cricinfo.ts?raw';
import l45src from './l45-course-registration-system.ts?raw';
import l46src from './l46-online-stock-brokerage-system.ts?raw';
import l47src from './l47-music-streaming-service-like-spotify.ts?raw';

export const LLD_BATCH_06: ReadonlyArray<LldProblem<never, never>> = [
  l42 as unknown as LldProblem<never, never>,
  l43 as unknown as LldProblem<never, never>,
  l44 as unknown as LldProblem<never, never>,
  l45 as unknown as LldProblem<never, never>,
  l46 as unknown as LldProblem<never, never>,
  l47 as unknown as LldProblem<never, never>,
];

export const LLD_SOURCE_TEXT_06: Readonly<Record<string, string>> = {
  'lld-42': l42src,
  'lld-43': l43src,
  'lld-44': l44src,
  'lld-45': l45src,
  'lld-46': l46src,
  'lld-47': l47src,
};
