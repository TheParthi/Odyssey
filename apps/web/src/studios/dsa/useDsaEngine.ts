import type { EngineUnavailable, ExecutionResult, ProgramFault } from '@odyssey/contracts';
import type {
  DsaOutcome,
  DsaProgram,
  Frame,
  OpsVerdict,
  StructureId,
  WorkerReply,
  WorkerRequest,
} from '@odyssey/engine-dsa';
import { useCallback, useEffect, useRef, useState } from 'react';
import { noteWorkerStarted, noteWorkerStopped } from '../../app/diagnostics.js';

export type DsaRunState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'running' }
  | { readonly kind: 'fault'; readonly fault: ProgramFault; readonly source: string }
  | { readonly kind: 'unavailable'; readonly reason: EngineUnavailable }
  | {
      readonly kind: 'done';
      readonly result: ExecutionResult<Frame, DsaOutcome>;
      readonly source: string;
    };

export type Verdicts = Readonly<Record<string, OpsVerdict>>;

/**
 * Owns the engine worker.
 *
 * There is nothing to download — the engine is a few kilobytes of TypeScript, not a 3 MB
 * WebAssembly build — so there is no opt-in gate and no byte progress, and this studio honestly
 * has neither. What there IS, and what `AC-MVP-29` requires, is a real failure path: a Worker
 * can fail to construct, and when it does the studio says so rather than hanging on a spinner.
 * That state is reachable in a test by passing a factory that throws, which is how it is
 * verified rather than assumed.
 */
export function useDsaEngine(makeWorker: (() => Worker) | undefined = defaultWorker) {
  const [state, setState] = useState<DsaRunState>({ kind: 'idle' });
  const [verdicts, setVerdicts] = useState<Verdicts>({});
  const worker = useRef<Worker | null>(null);
  const nextId = useRef(1);
  const pending = useRef(new Map<number, (reply: WorkerReply) => void>());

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
    noteWorkerStarted('odyssey-dsa-engine');
    worker.current = w;
    const inFlight = pending.current;
    w.onmessage = (event: MessageEvent<WorkerReply>) => {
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
      noteWorkerStopped('odyssey-dsa-engine');
      worker.current = null;
      inFlight.clear();
    };
  }, [makeWorker]);

  const send = useCallback(
    (make: (id: number) => WorkerRequest, onReply: (reply: WorkerReply) => void): boolean => {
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

  const run = useCallback(
    (program: DsaProgram): void => {
      const sent = send(
        (id) => ({ id, kind: 'run', program }),
        (reply) => {
          if (reply.kind !== 'run') return;
          if (!reply.ok) {
            setState({
              kind: 'fault',
              fault: {
                message: reply.fault.message,
                ...(reply.fault.offset === undefined ? {} : { offset: reply.fault.offset }),
                ...(reply.fault.remedy === undefined ? {} : { remedy: reply.fault.remedy }),
              },
              source: program.source,
            });
            return;
          }
          const result = JSON.parse(reply.payload) as ExecutionResult<Frame, DsaOutcome>;
          setState({ kind: 'done', result, source: program.source });
        },
      );
      if (sent) setState({ kind: 'running' });
    },
    [send],
  );

  /** Mark a `write-operations` exercise by executing both sequences in the worker. */
  const verify = useCallback(
    (
      exerciseId: string,
      structure: StructureId,
      learnerSource: string,
      referenceOps: ReadonlyArray<string>,
    ): void => {
      send(
        (id) => ({ id, kind: 'verify', structure, learnerSource, referenceOps }),
        (reply) => {
          if (reply.kind !== 'verify') return;
          const verdict = JSON.parse(reply.verdict) as OpsVerdict;
          setVerdicts((current) => ({ ...current, [exerciseId]: verdict }));
        },
      );
    },
    [send],
  );

  const reset = useCallback(() => {
    setState({ kind: 'idle' });
  }, []);

  return { state, verdicts, run, verify, reset };
}

function defaultWorker(): Worker {
  return new Worker(new URL('./engine.worker.ts', import.meta.url), {
    type: 'module',
    name: 'odyssey-dsa-engine',
  });
}
