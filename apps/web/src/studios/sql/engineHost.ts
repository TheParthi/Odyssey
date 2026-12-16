import { EngineSlot } from '@odyssey/engine-sql';
import { loadPGliteEngine, onEngineStopped } from './engine/loader.js';
import { noteEngineStopped } from '../../app/diagnostics.js';

/**
 * One SQL engine per page, shared by everything that needs one.
 *
 * Before this, `useEngine` created an `EngineSlot` inside `useMemo`, which means per mount.
 * SQL Studio and the Project Engineering Lab are separate lazy routes, so visiting both — or
 * visiting one, leaving and coming back — built a second slot, started a second PGlite engine,
 * and left the first running with no reference to it. Two WebAssembly PostgreSQL instances is
 * roughly a gigabyte, and on a mid-range phone it is the difference between working and not.
 *
 * The slot therefore lives here, at module scope, and callers acquire it. It is **not disposed
 * when the last caller leaves**, deliberately: the engine takes a download and an `initdb` to
 * start, and throwing it away on a navigation to the dashboard would make coming back slow for
 * no gain — the leak was never that the engine outlived a route, it was that a *second* one
 * could exist. `shutdown()` is the explicit way to give the memory back, and the engine panel
 * offers it.
 */
let slot: EngineSlot | null = null;
let holders = 0;

export function acquireEngineSlot(): EngineSlot {
  if (slot === null) {
    const created = new EngineSlot(loadPGliteEngine);
    // A statement that ran too long takes its worker with it; the next Run starts a new one.
    onEngineStopped(() => {
      created.reset();
      noteEngineStopped();
    });
    slot = created;
  }
  holders += 1;
  return slot;
}

export function releaseEngineSlot(): void {
  holders = Math.max(0, holders - 1);
}

/** How many mounted components are holding the slot. Read by the diagnostics panel. */
export function engineHolders(): number {
  return holders;
}

/**
 * Shut the engine down and release the WASM instance.
 *
 * The slot is dropped too, so the next `acquireEngineSlot` starts clean rather than handing
 * back a slot holding a disposed engine.
 */
export async function shutdownEngine(): Promise<void> {
  const current = slot;
  slot = null;
  if (current === null) return;
  current.cancel();
  const state = current.state;
  if (state.kind === 'ready') await state.engine.dispose();
  noteEngineStopped();
}
