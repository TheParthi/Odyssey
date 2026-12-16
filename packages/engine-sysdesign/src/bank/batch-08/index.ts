import type { BankProblem } from '../types.js';
import { p133 } from './p133-correlation-id-audit.js';
import { p134 } from './p134-alert-dedup.js';
import { p135 } from './p135-duration-alerts.js';
import { p136 } from './p136-histogram-aggregate.js';
import { p137 } from './p137-nearest-rank-percentiles.js';
import { p138 } from './p138-log-backpressure.js';
import { p139 } from './p139-log-schema-drift.js';
import { p147 } from './p147-key-blast-radius.js';
import { p148 } from './p148-rbac-effective.js';
import { p149 } from './p149-separation-of-duty.js';
import p133src from './p133-correlation-id-audit.ts?raw';
import p134src from './p134-alert-dedup.ts?raw';
import p135src from './p135-duration-alerts.ts?raw';
import p136src from './p136-histogram-aggregate.ts?raw';
import p137src from './p137-nearest-rank-percentiles.ts?raw';
import p138src from './p138-log-backpressure.ts?raw';
import p139src from './p139-log-schema-drift.ts?raw';
import p147src from './p147-key-blast-radius.ts?raw';
import p148src from './p148-rbac-effective.ts?raw';
import p149src from './p149-separation-of-duty.ts?raw';

/**
 * Batch 8 (2026-12-07): the last free rows — Observability (133–139) and Security (147–149).
 */
export const BATCH_08: ReadonlyArray<BankProblem<never, never>> = [
  p133,
  p134,
  p135,
  p136,
  p137,
  p138,
  p139,
  p147,
  p148,
  p149,
] as unknown as ReadonlyArray<BankProblem<never, never>>;

export const SOURCE_TEXT_08: Readonly<Record<string, string>> = {
  'sd-133': p133src,
  'sd-134': p134src,
  'sd-135': p135src,
  'sd-136': p136src,
  'sd-137': p137src,
  'sd-138': p138src,
  'sd-139': p139src,
  'sd-147': p147src,
  'sd-148': p148src,
  'sd-149': p149src,
};
