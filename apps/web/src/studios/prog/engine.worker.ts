/// <reference lib="webworker" />
import { run, runTests, type ProgReply, type ProgRequest, type TestCase } from '@odyssey/engine-prog';

/**
 * The Ody interpreter's worker.
 *
 * The interpreter's own step budget is the real protection against a runaway program — a
 * worker cannot interrupt a synchronous loop, so a timeout here would leave the thread spinning
 * forever and tell the learner nothing about where their program was. The worker exists so the
 * page stays responsive while a program runs, and so `AC-MVP-29`'s engine-unavailable path has
 * something that can genuinely fail.
 */
self.onmessage = (event: MessageEvent<ProgRequest>) => {
  const request = event.data;
  if (request.kind === 'run') {
    const result = run(request.source, { stdin: request.stdin });
    const reply: ProgReply = { id: request.id, kind: 'run', payload: JSON.stringify(result) };
    self.postMessage(reply);
    return;
  }
  const outcome = runTests(request.source, request.cases as ReadonlyArray<TestCase>);
  const reply: ProgReply = { id: request.id, kind: 'test', payload: JSON.stringify(outcome) };
  self.postMessage(reply);
};
