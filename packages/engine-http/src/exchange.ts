/**
 * The HTTP capability M10 project 3 needed, and the one it deliberately does not have.
 *
 * **What is real.** The learner writes a request handler in Ody. This module runs it, in the
 * `@odyssey/engine-prog` interpreter, against requests it constructs — and then holds the
 * return value to HTTP's actual rules: a status code in range, a body that is data, `204` with
 * nothing in it, a method the handler was asked about. A handler that returns `{"status": 200}`
 * for a resource that does not exist fails here, because 200 is a claim about the world. The
 * learner's code really executes; the step budget, the faults and the step count all come from
 * the interpreter, exactly as they do in the Programming Studio.
 *
 * **What is modelled, and says so.** There is no socket, no TCP, no TLS, no HTTP parser, no
 * server process and no port. Nothing here is a web server. The request line and headers are
 * constructed by this module and labelled `derived`; the transport is absent, not simulated.
 * A learner is told this in the workspace, because "you have written an HTTP API" would be the
 * exact species of false claim ADR-0008 exists to prevent. What they have written is a request
 * handler, and the part of an API that holds the thinking is the handler.
 *
 * **Why state lives in the run.** A REST API is only interesting across more than one request:
 * POST a book, then GET it back. So a scenario is a *sequence* of requests executed inside a
 * single interpreter run, which is what makes the learner's module-level store persist between
 * them for the same reason a real process's memory does — and what makes a handler that forgets
 * its writes fail honestly.
 */
import { run, type RunResult, type Snap } from '@odyssey/engine-prog';
import { mintReal } from '@odyssey/provenance/mint';
import type { Tagged } from '@odyssey/contracts';
import { NotData, fromSnap, pretty, sameData, toOdyLiteral, type JsonValue } from './json.js';

export const ENGINE_ID = 'odyssey-http@1';

/** The handler the learner is asked to define. Named once, here, and nowhere else. */
export const HANDLER = 'handle';

/** Where the sequence of responses is collected. Underscored so it cannot collide by accident. */
const SINK = '__exchanges';

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface HttpRequest {
  readonly method: Method;
  readonly path: string;
  /** Query parameters, already split out — parsing a query string is not this module's lesson. */
  readonly query?: Readonly<Record<string, string>>;
  readonly body?: JsonValue;
}

export interface HttpResponse {
  readonly status: number;
  readonly body: JsonValue | undefined;
  /** Constructed by this module from the status and body. Never claimed as the handler's. */
  readonly headers: ReadonlyArray<readonly [string, string]>;
}

/** A handler that broke a rule of HTTP, or of Ody. Not a wrong answer — a fault. */
export interface ExchangeFault {
  readonly message: string;
  readonly remedy: string;
  /** Set when the interpreter reported a line. Absent for a rule this module enforced. */
  readonly line: number | null;
}

export type Exchange =
  | { readonly kind: 'answered'; readonly request: HttpRequest; readonly response: HttpResponse }
  | { readonly kind: 'faulted'; readonly request: HttpRequest; readonly fault: ExchangeFault }
  | { readonly kind: 'unreached'; readonly request: HttpRequest };

export interface ScenarioResult {
  readonly exchanges: ReadonlyArray<Exchange>;
  /** The whole run, so the studio can show printed output and the step count it really used. */
  readonly run: RunResult;
  /** The driver this module appended, shown to the learner so nothing runs off-screen. */
  readonly driver: string;
  readonly executedAt: string;
}

/* ------------------------------------------------------------------ driving */

function requestLiteral(r: HttpRequest): string {
  const value: JsonValue = {
    method: r.method,
    path: r.path,
    query: r.query === undefined ? {} : { ...r.query },
    body: r.body === undefined ? null : r.body,
  };
  return toOdyLiteral(value);
}

export function buildDriver(requests: ReadonlyArray<HttpRequest>): string {
  const lines = [`${SINK} = []`];
  for (const r of requests) {
    lines.push(`${SINK}.append(${HANDLER}(${requestLiteral(r)}))`);
  }
  return lines.join('\n');
}

/* ------------------------------------------------------------- HTTP's rules */

const STATUS_TEXT: Readonly<Record<number, string>> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  422: 'Unprocessable Content',
  500: 'Internal Server Error',
};

export const statusText = (s: number): string => STATUS_TEXT[s] ?? '';

function headersFor(status: number, body: JsonValue | undefined): ReadonlyArray<readonly [string, string]> {
  if (status === 204 || body === undefined) return [];
  const text = pretty(body);
  return [
    ['content-type', 'application/json'],
    ['content-length', String(new TextEncoder().encode(text).byteLength)],
  ];
}

/**
 * Turn one returned value into a response, or say why it is not one.
 *
 * Every rule here is a rule of HTTP rather than a house style, and each is stated in the
 * message so a learner learns the rule and not merely that Odyssey disliked their code.
 */
export function asResponse(returned: JsonValue): HttpResponse | ExchangeFault {
  if (returned === null || typeof returned !== 'object' || Array.isArray(returned)) {
    return {
      message: `The handler returned ${JSON.stringify(returned)}, which is not a response.`,
      remedy: `Return a dictionary with a "status", and a "body" when there is something to send.`,
      line: null,
    };
  }
  const o = returned as { readonly [k: string]: JsonValue };
  if (!('status' in o)) {
    return {
      message: 'The handler returned a dictionary with no "status" in it.',
      remedy: 'Every HTTP response carries a status code. Add `"status": 200`, or whichever code fits.',
      line: null,
    };
  }
  const status = o['status'];
  if (typeof status !== 'number' || !Number.isInteger(status)) {
    return {
      message: `The status was ${JSON.stringify(status)}, which is not a status code.`,
      remedy: 'A status code is a whole number — 200, 201, 404. Not text, and not a decimal.',
      line: null,
    };
  }
  if (status < 100 || status > 599) {
    return {
      message: `${String(status)} is not an HTTP status code.`,
      remedy: 'Codes run from 100 to 599: 2xx worked, 4xx the caller got it wrong, 5xx you did.',
      line: null,
    };
  }
  const body = 'body' in o ? o['body'] : undefined;
  if (status === 204 && body !== undefined && body !== null) {
    return {
      message: '204 means "no content", but the handler sent a body with it.',
      remedy: 'Either drop the body, or use 200 and send it. 204 with a body is a contradiction.',
      line: null,
    };
  }
  const effective = status === 204 ? undefined : body;
  return { status, body: effective, headers: headersFor(status, effective) };
}

const isFault = (x: HttpResponse | ExchangeFault): x is ExchangeFault => 'message' in x;

/* ------------------------------------------------------------------ running */

export function runScenario(
  source: string,
  requests: ReadonlyArray<HttpRequest>,
  options: { readonly now?: () => string } = {},
): ScenarioResult {
  const executedAt = (options.now ?? (() => new Date().toISOString()))();
  const driver = buildDriver(requests);
  // A response body nests deeper than the inspector default carries, so ask for more.
  // Past this depth a node arrives as `callable` and `fromSnap` refuses it by name: the one
  // thing that must not happen is a body that comes back quietly flattened.
  const result = run(`${source}\n${driver}`, { globalsDepth: 12 });

  const base = {
    run: result,
    driver,
    executedAt,
  };

  if (result.syntaxFault !== null) {
    const fault: ExchangeFault = {
      message: result.syntaxFault.message,
      remedy: result.syntaxFault.remedy,
      line: null,
    };
    return {
      ...base,
      exchanges: requests.map((request, i) =>
        i === 0 ? { kind: 'faulted' as const, request, fault } : { kind: 'unreached' as const, request },
      ),
    };
  }

  const sink = result.globals.find(([k]) => k === SINK);
  const answered: JsonValue[] = [];
  let readFault: ExchangeFault | null = null;
  if (sink !== undefined) {
    const snap: Snap = sink[1];
    if (snap.t === 'list') {
      for (const item of snap.items) {
        try {
          answered.push(fromSnap(item));
        } catch (err) {
          readFault = {
            message: err instanceof NotData ? err.message : String(err),
            remedy: 'Build the body out of dictionaries, lists, text and numbers.',
            line: null,
          };
          break;
        }
      }
    }
  }

  // The interpreter's fault, if any, belongs to the FIRST request that produced no response:
  // the appends run in order, so the length of the sink says how far the sequence got.
  const runFault: ExchangeFault | null =
    result.exhausted
      ? {
          message: `The handler ran ${result.budget.toLocaleString()} steps without finishing.`,
          remedy: 'Something is looping forever. A `while` whose condition never changes is the usual cause.',
          line: null,
        }
      : result.fault !== null
        ? {
            message: result.fault.message,
            remedy: result.fault.remedy,
            line: result.fault.line,
          }
        : null;

  // A program with no handler faults with the interpreter's generic "there is no variable
  // called handle", which is true and unhelpful here. The globals say whether one was defined,
  // so the specific message wins.
  const hasHandler = result.globals.some(([k, v]) => k === HANDLER && v.t === 'callable');
  const missingHandler: ExchangeFault = {
    message: `The program defines no ${HANDLER}(request).`,
    remedy: `Define \`def ${HANDLER}(request):\` and \`return\` a response from it.`,
    line: null,
  };

  const exchanges: Exchange[] = [];
  requests.forEach((request, i) => {
    const returned = answered[i];
    if (returned !== undefined) {
      const r = asResponse(returned);
      exchanges.push(
        isFault(r)
          ? { kind: 'faulted', request, fault: r }
          : { kind: 'answered', request, response: r },
      );
      return;
    }
    const first = i === answered.length;
    const fault = hasHandler ? (readFault ?? runFault) : missingHandler;
    if (first && fault !== null) {
      exchanges.push({ kind: 'faulted', request, fault });
      return;
    }
    if (first) {
      exchanges.push({
        kind: 'faulted',
        request,
        fault: {
          message: `The program defines no ${HANDLER}(request), or it returned nothing.`,
          remedy: `Define \`def ${HANDLER}(request):\` and \`return\` a response from it.`,
          line: null,
        },
      });
      return;
    }
    exchanges.push({ kind: 'unreached', request });
  });

  return { ...base, exchanges };
}

/* ------------------------------------------------------------------ marking */

export interface Expectation {
  readonly status: number;
  /** Omitted when the case does not care what came back — a 204, or a created id you cannot know. */
  readonly body?: JsonValue;
  /** Checked instead of `body` when only part of the body is fixed by the requirement. */
  readonly bodyHas?: Readonly<Record<string, JsonValue>>;
}

export interface HttpCase {
  readonly name: string;
  /** The whole sequence. State persists across it, inside one run of the learner's program. */
  readonly requests: ReadonlyArray<HttpRequest>;
  /** One expectation per request, in order. */
  readonly expect: ReadonlyArray<Expectation>;
}

export interface StepVerdict {
  readonly request: HttpRequest;
  readonly passed: boolean;
  readonly actual: string;
  readonly expected: string;
  readonly fault: string | null;
  readonly response: HttpResponse | null;
}

export interface CaseVerdict {
  readonly name: string;
  readonly passed: boolean;
  readonly steps: ReadonlyArray<StepVerdict>;
  readonly scenario: ScenarioResult;
}

export interface HttpOutcome {
  readonly cases: ReadonlyArray<CaseVerdict>;
  readonly passed: number;
  readonly total: number;
  readonly allPassed: boolean;
  /**
   * The exchanges that actually happened, tagged `real` because they did. This is the only
   * `real` claim this engine makes: the handler ran and returned these. The request line and
   * the headers around them are `derived`, and the workspace says so.
   */
  readonly executed: Tagged<ReadonlyArray<Exchange>>;
}

const describe = (e: Expectation): string =>
  e.body !== undefined
    ? `${String(e.status)} ${pretty(e.body)}`
    : e.bodyHas !== undefined
      ? `${String(e.status)} with ${Object.keys(e.bodyHas).map((k) => `"${k}"`).join(', ')}`
      : String(e.status);

function judge(exchange: Exchange, expect: Expectation): StepVerdict {
  if (exchange.kind === 'unreached') {
    return {
      request: exchange.request,
      passed: false,
      actual: 'never reached',
      expected: describe(expect),
      fault: 'An earlier request in this sequence failed, so this one never ran.',
      response: null,
    };
  }
  if (exchange.kind === 'faulted') {
    return {
      request: exchange.request,
      passed: false,
      actual: '',
      expected: describe(expect),
      fault:
        exchange.fault.line === null
          ? `${exchange.fault.message} ${exchange.fault.remedy}`
          : `Line ${String(exchange.fault.line)}: ${exchange.fault.message} ${exchange.fault.remedy}`,
      response: null,
    };
  }

  const { response } = exchange;
  const actual =
    response.body === undefined
      ? String(response.status)
      : `${String(response.status)} ${pretty(response.body)}`;

  if (response.status !== expect.status) {
    return {
      request: exchange.request,
      passed: false,
      actual,
      expected: describe(expect),
      fault: null,
      response,
    };
  }
  if (expect.body !== undefined) {
    const ok = response.body !== undefined && sameData(response.body, expect.body);
    return {
      request: exchange.request,
      passed: ok,
      actual,
      expected: describe(expect),
      fault: null,
      response,
    };
  }
  if (expect.bodyHas !== undefined) {
    const got = response.body;
    const ok =
      got !== null &&
      typeof got === 'object' &&
      !Array.isArray(got) &&
      Object.entries(expect.bodyHas).every(([k, v]) =>
        sameData((got as { readonly [key: string]: JsonValue })[k] ?? null, v),
      );
    return {
      request: exchange.request,
      passed: ok,
      actual,
      expected: describe(expect),
      fault: null,
      response,
    };
  }
  return {
    request: exchange.request,
    passed: true,
    actual,
    expected: describe(expect),
    fault: null,
    response,
  };
}

export function runHttpCases(
  source: string,
  cases: ReadonlyArray<HttpCase>,
  options: { readonly now?: () => string } = {},
): HttpOutcome {
  const now = options.now ?? (() => new Date().toISOString());
  const executedAt = now();
  const verdicts: CaseVerdict[] = [];
  const executed: Exchange[] = [];

  for (const c of cases) {
    const scenario = runScenario(source, c.requests, { now });
    executed.push(...scenario.exchanges);
    const steps = scenario.exchanges.map((e, i) =>
      judge(e, c.expect[i] ?? { status: 0 }),
    );
    verdicts.push({
      name: c.name,
      passed: steps.length > 0 && steps.every((s) => s.passed),
      steps,
      scenario,
    });
  }

  const passed = verdicts.filter((v) => v.passed).length;
  return {
    cases: verdicts,
    passed,
    total: verdicts.length,
    allPassed: verdicts.length > 0 && passed === verdicts.length,
    executed: mintReal(executed as ReadonlyArray<Exchange>, ENGINE_ID, executedAt),
  };
}
