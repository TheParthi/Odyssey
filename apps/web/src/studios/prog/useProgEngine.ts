import type { EngineUnavailable } from '@odyssey/contracts';
import type { ProgReply, ProgRequest, RunResult, TestOutcome } from '@odyssey/engine-prog';
import { useCallback, useEffect, useRef, useState } from 'react';
import { noteWorkerStarted, noteWorkerStopped } from '../../app/diagnostics.js';

export type ProgState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'running' }
  | { readonly kind: 'unavailable'; readonly reason: EngineUnavailable }
  | { readonly kind: 'done'; readonly result: RunResult; readonly source: string };

export type Outcomes = Readonly<Record<string, TestOutcome>>;

/**
 * Owns the Ody worker.
 *
 * Nothing is downloaded, so there is no opt-in gate and no byte progress — this studio honestly
 * has neither. What it does have is a real failure path: a Worker can fail to construct, and
 * when it does the studio says so instead of leaving a Run button that does nothing.
 */
export function useProgEngine(makeWorker: (() => Worker) | undefined = defaultWorker) {
  const [state, setState] = useState<ProgState>({ kind: 'idle' });
  const [outcomes, setOutcomes] = useState<Outcomes>({});
  const worker = useRef<Worker | null>(null);
  const nextId = useRef(1);
  const pending = useRef(new Map<number, (reply: ProgReply) => void>());

  useEffect(() => {
    let w: Worker;
    try {
      w = makeWorker();
    } catch (err) {
      setState({
        kind: 'unavailable',
        reason: {
          kind: 'failed',
          detail: err instanceof Error ? err.message : 'the background thread could not start',
        },
      });
      return;
    }
    noteWorkerStarted('odyssey-prog-engine');
    worker.current = w;
    const inFlight = pending.current;
    w.onmessage = (event: MessageEvent<ProgReply>) => {
      const resolve = inFlight.get(event.data.id);
      if (resolve === undefined) return;
      inFlight.delete(event.data.id);
      resolve(event.data);
    };
    w.onerror = () => {
      setState({
        kind: 'unavailable',
        reason: { kind: 'failed', detail: 'the background thread stopped unexpectedly' },
      });
    };
    return () => {
      w.terminate();
      noteWorkerStopped('odyssey-prog-engine');
      worker.current = null;
      inFlight.clear();
    };
  }, [makeWorker]);

  const send = useCallback(
    (make: (id: number) => ProgRequest, onReply: (reply: ProgReply) => void): boolean => {
      const w = worker.current;
      if (w === null) {
        setState({
          kind: 'unavailable',
          reason: { kind: 'failed', detail: 'the background thread is not available' },
        });
        return false;
      }
      const id = nextId.current++;
      pending.current.set(id, onReply);
      w.postMessage(make(id));
      return true;
    },
    [],
  );

  const runProgram = useCallback(
    (source: string, stdin: ReadonlyArray<string>): void => {
      const sent = send(
        (id) => ({ id, kind: 'run', source, stdin }),
        (reply) => {
          if (reply.kind !== 'run') return;
          setState({ kind: 'done', result: JSON.parse(reply.payload) as RunResult, source });
        },
      );
      if (sent) setState({ kind: 'running' });
    },
    [send],
  );

  const test = useCallback(
    (exerciseId: string, source: string, cases: ReadonlyArray<unknown>): void => {
      send(
        (id) => ({ id, kind: 'test', source, cases: cases as never }),
        (reply) => {
          if (reply.kind !== 'test') return;
          const outcome = JSON.parse(reply.payload) as TestOutcome;
          setOutcomes((current) => ({ ...current, [exerciseId]: outcome }));
        },
      );
    },
    [send],
  );

  return { state, outcomes, runProgram, test };
}

function defaultWorker(): Worker {
  return new Worker(new URL('./engine.worker.ts', import.meta.url), {
    type: 'module',
    name: 'odyssey-prog-engine',
  });
}
