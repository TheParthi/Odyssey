import { describe, expect, it } from 'vitest';
import { asResponse, buildDriver, runHttpCases, runScenario, type HttpCase } from './exchange.js';
import { canonical, fromSnap, toOdyLiteral } from './json.js';

const ECHO = `def handle(request):
    return {"status": 200, "body": {"saw": request["method"]}}
`;

describe('crossing the Ody boundary', () => {
  it('writes a request as a literal Ody can read', () => {
    expect(toOdyLiteral({ a: 1, b: null, c: true, d: [1, 'x'] })).toBe(
      '{"a": 1, "b": None, "c": True, "d": [1, "x"]}',
    );
  });

  it('reads numbers back as numbers, not as the text a learner would have seen', () => {
    const r = runScenario('def handle(request):\n    return {"status": 200, "body": 7}\n', [
      { method: 'GET', path: '/n' },
    ]);
    const first = r.exchanges[0];
    expect(first?.kind).toBe('answered');
    if (first?.kind === 'answered') expect(first.response.body).toBe(7);
  });

  it('ignores key order when comparing bodies', () => {
    expect(canonical({ b: 1, a: 2 })).toBe(canonical({ a: 2, b: 1 }));
  });

  it('refuses a body that is not data, by name', () => {
    expect(() => fromSnap({ t: 'callable', text: '<function f>' })).toThrow(/not.*data|cannot be sent/i);
  });
});

describe('the driver is the whole of what runs', () => {
  it('appends one call per request and nothing else', () => {
    expect(buildDriver([{ method: 'GET', path: '/a' }])).toBe(
      '__exchanges = []\n__exchanges.append(handle({"method": "GET", "path": "/a", "query": {}, "body": None}))',
    );
  });

  it('keeps state across the sequence, because one run means one process', () => {
    const src = `store = []
def handle(request):
    if request["method"] == "POST":
        store.append(request["body"]["title"])
        return {"status": 201, "body": {"title": request["body"]["title"]}}
    return {"status": 200, "body": {"titles": store}}
`;
    const r = runScenario(src, [
      { method: 'POST', path: '/books', body: { title: 'Dune' } },
      { method: 'GET', path: '/books' },
    ]);
    const second = r.exchanges[1];
    expect(second?.kind).toBe('answered');
    if (second?.kind === 'answered') {
      expect(second.response.body).toEqual({ titles: ['Dune'] });
    }
  });
});

describe("HTTP's rules, enforced rather than assumed", () => {
  it('refuses a response with no status', () => {
    const r = asResponse({ body: {} });
    expect('message' in r && r.message).toMatch(/no "status"/);
  });

  it('refuses a status outside 100–599', () => {
    const r = asResponse({ status: 42 });
    expect('message' in r && r.message).toMatch(/not an HTTP status code/);
  });

  it('refuses text where a status code belongs', () => {
    const r = asResponse({ status: '200' });
    expect('message' in r && r.message).toMatch(/not a status code/);
  });

  it('refuses 204 with a body, and says why it is a contradiction', () => {
    const r = asResponse({ status: 204, body: { a: 1 } });
    expect('message' in r && r.message).toMatch(/no content/i);
  });

  it('allows 204 with no body and sends no headers with it', () => {
    const r = asResponse({ status: 204 });
    expect('headers' in r && r.headers).toEqual([]);
  });

  it('derives content-type and a byte length for a body', () => {
    const r = asResponse({ status: 200, body: { a: 'é' } });
    expect('headers' in r && r.headers).toEqual([
      ['content-type', 'application/json'],
      ['content-length', '15'],
    ]);
  });

  it('refuses a handler that returns something that is not a response at all', () => {
    const r = asResponse(['ok']);
    expect('message' in r && r.message).toMatch(/not a response/);
  });
});

describe('faults are faults, not wrong answers', () => {
  it('points at the line the handler broke on', () => {
    const r = runScenario('def handle(request):\n    return {"status": nope}\n', [
      { method: 'GET', path: '/x' },
    ]);
    const first = r.exchanges[0];
    expect(first?.kind).toBe('faulted');
    if (first?.kind === 'faulted') expect(first.fault.line).toBe(2);
  });

  it('says when there is no handler at all', () => {
    const r = runScenario('x = 1\n', [{ method: 'GET', path: '/x' }]);
    const first = r.exchanges[0];
    expect(first?.kind).toBe('faulted');
    if (first?.kind === 'faulted') expect(first.fault.message).toMatch(/defines no handle\(request\)/);
  });

  it('marks the requests after a fault unreached rather than failed', () => {
    const src = `n = 0
def handle(request):
    global_fail = 1 / 0
    return {"status": 200}
`;
    const r = runScenario(src, [
      { method: 'GET', path: '/a' },
      { method: 'GET', path: '/b' },
    ]);
    expect(r.exchanges[0]?.kind).toBe('faulted');
    expect(r.exchanges[1]?.kind).toBe('unreached');
  });

  it('catches a handler that loops forever with a budget, not a timeout', () => {
    const src = 'def handle(request):\n    while True:\n        pass\n';
    const r = runScenario(src, [{ method: 'GET', path: '/spin' }]);
    const first = r.exchanges[0];
    expect(first?.kind).toBe('faulted');
    if (first?.kind === 'faulted') expect(first.fault.message).toMatch(/steps without finishing/);
  });
});

describe('marking a case', () => {
  const cases: ReadonlyArray<HttpCase> = [
    {
      name: 'echoes the method',
      requests: [{ method: 'GET', path: '/echo' }],
      expect: [{ status: 200, body: { saw: 'GET' } }],
    },
  ];

  it('passes a handler that answers correctly, and tags the exchanges real', () => {
    const out = runHttpCases(ECHO, cases, { now: () => '2026-12-06T00:00:00.000Z' });
    expect(out.allPassed).toBe(true);
    expect(out.executed.provenance).toBe('real');
    if (out.executed.provenance === 'real') {
      expect(out.executed.engine).toBe('odyssey-http@1');
      expect(out.executed.executedAt).toBe('2026-12-06T00:00:00.000Z');
    }
  });

  it('fails a handler that returns the right body with the wrong status', () => {
    const out = runHttpCases(
      'def handle(request):\n    return {"status": 201, "body": {"saw": "GET"}}\n',
      cases,
    );
    expect(out.allPassed).toBe(false);
    expect(out.cases[0]?.steps[0]?.actual).toMatch(/^201/);
  });

  it('accepts a body that carries more than the requirement fixed', () => {
    const out = runHttpCases(
      'def handle(request):\n    return {"status": 200, "body": {"id": 1, "title": "Dune"}}\n',
      [
        {
          name: 'created',
          requests: [{ method: 'GET', path: '/b' }],
          expect: [{ status: 200, bodyHas: { title: 'Dune' } }],
        },
      ],
    );
    expect(out.allPassed).toBe(true);
  });
});
