// @odyssey/engine-http — request handlers, executed; HTTP's rules, enforced; no transport.
//
// Read `exchange.ts`'s header before using this: the line between what is real here and what
// is modelled is the whole point of the package, and it is narrow enough to be worth reading
// twice. In one sentence: the learner's handler really runs and is really held to HTTP's rules,
// and there is no server, no socket and no port anywhere in Odyssey.

export {
  ENGINE_ID,
  HANDLER,
  asResponse,
  buildDriver,
  runHttpCases,
  runScenario,
  statusText,
  type CaseVerdict,
  type Exchange,
  type ExchangeFault,
  type Expectation,
  type HttpCase,
  type HttpOutcome,
  type HttpRequest,
  type HttpResponse,
  type Method,
  type ScenarioResult,
  type StepVerdict,
} from './exchange.js';
export {
  NotData,
  canonical,
  fromSnap,
  pretty,
  sameData,
  toOdyLiteral,
  type JsonValue,
} from './json.js';
