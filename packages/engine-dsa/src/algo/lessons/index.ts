import { SHEET_LESSONS } from './sheet-lessons.js';
import type { Lesson } from './types.js';

export type { Lesson } from './types.js';

/** Every Odyssey Sheet learning item that has an Odyssey lesson, in sheet order. */
export const LESSONS: ReadonlyArray<Lesson> = [...SHEET_LESSONS];
