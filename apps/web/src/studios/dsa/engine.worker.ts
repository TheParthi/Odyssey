/// <reference lib="webworker" />
import {
  ProgramFaultError,
  runProgram,
  verifyOperations,
  type WorkerReply,
  type WorkerRequest,
} from '@odyssey/engine-dsa';

/**
 * The engine's worker entry point.
 *
 * Not for provenance — ADR-0015 decision 1 makes `real` about an execution being instrumented,
 * not about which thread ran it. It is here for two other reasons, both honest:
 *
 * 1. **The page stays responsive.** A learner can write an operation sequence long enough to
 *    cost real time, and a frozen interface during a step-through lesson would be absurd.
 * 2. **`AC-MVP-29` has a real failure path.** A Worker can fail to construct — blocked by
 *    policy, out of memory — and the studio must say so rather than hang. Without a worker
 *    there would be nothing to fail and the engine-unavailable state would be decorative.
 */
self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;

  if (request.kind === 'verify') {
    const verdict = verifyOperations(
      request.structure,
      request.learnerSource,
      request.referenceOps,
    );
    const reply: WorkerReply = {
      id: request.id,
      kind: 'verify',
      verdict: JSON.stringify(verdict),
    };
    self.postMessage(reply);
    return;
  }

  try {
    const run = runProgram(request.program);
    const reply: WorkerReply = {
      id: request.id,
      kind: 'run',
      ok: true,
      payload: JSON.stringify(run.result),
    };
    self.postMessage(reply);
  } catch (err) {
    const fault =
      err instanceof ProgramFaultError
        ? err.fault
        : { message: err instanceof Error ? err.message : 'The engine failed.' };
    const reply: WorkerReply = {
      id: request.id,
      kind: 'run',
      ok: false,
      fault: {
        message: fault.message,
        ...(fault.offset === undefined ? {} : { offset: fault.offset }),
        ...(fault.remedy === undefined ? {} : { remedy: fault.remedy }),
      },
    };
    self.postMessage(reply);
  }
};
