import { describe, expect, it } from 'vitest';
import { fromWireError, toWireError } from './protocol.js';

describe('the worker error boundary', () => {
  // A plain postMessage of an Error loses everything but the message, and PostgreSQL's
  // position and hint are the two fields a learner most needs.
  it('carries position, hint and detail across the boundary', () => {
    const pg = Object.assign(new Error('syntax error at or near "form"'), {
      position: '8',
      hint: 'Perhaps you meant FROM.',
      detail: 'while parsing',
    });
    const round = fromWireError(toWireError(pg)) as Error & Record<string, unknown>;
    expect(round.message).toBe('syntax error at or near "form"');
    expect(round['position']).toBe('8');
    expect(round['hint']).toBe('Perhaps you meant FROM.');
    expect(round['detail']).toBe('while parsing');
  });

  it('omits fields that were not there rather than sending nulls', () => {
    expect(toWireError(new Error('plain'))).toEqual({ message: 'plain' });
  });

  it('survives something that is not an Error at all', () => {
    expect(toWireError('just a string').message).toBe('just a string');
    expect(toWireError(undefined).message).toBe('undefined');
  });
});
