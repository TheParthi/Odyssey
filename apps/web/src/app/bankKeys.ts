/**
 * Where each list keeps the learner's marks. Kept apart from the banks so the shell can count
 * ticks without downloading a catalogue. The Odyssey Sheet shares the DSA bank's marks: a sheet
 * position is a DSA catalogue id.
 */
export const BANK_KEYS = {
  dsa: 'odyssey:dsa-bank:v1',
  sql: 'odyssey:sql-bank:v1',
  sd: 'odyssey:sd-bank:v1',
  lld: 'odyssey:lld-bank:v1',
} as const;

/** Fired on window whenever a bank's marks are written in this tab (storage events only cross tabs). */
export const BANK_CHANGE_EVENT = 'odyssey:bank-change';
