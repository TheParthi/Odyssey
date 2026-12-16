import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly method: string;
}

const header = solveNote(
  'builds an object on which any method name can be called, calls the given name on it, and returns what the call gives back',
  'method',
  'A plain function is enough: the object is built and used inside it, and only the call\'s result leaves.',
  'Objects that answer any property: API clients, mocks in tests, builders that turn names into requests.',
);

const MAX = 30;
const TRICKY = ['toString', '__proto__', 'constructor', 'valueOf', 'hasOwnProperty'];
const CHARS = 'abcxyzABC019_$ -!.';

export const infiniteMethodObject = problem<In, string>({
  id: 'infinite-method-object',
  title: 'Infinite Method Object',
  source: restCredit(1048, 'Infinite Method Object', [
    tufPage('infinite-method-object', 'Infinite Method Object'),
    doocs(2690, 'Infinite Method Object'),
    leetcode('infinite-method-object', 2690, 'Infinite Method Object'),
  ]),
  family: 'string',
  catalogueIds: ['t1048'],
  fields: [{ name: 'method', label: 'Method name', hint: `Any text up to ${String(MAX)} characters, on one line. It may be empty.` }],
  limits: `A method name of 0–${String(MAX)} characters on one line. (The original allows up to 1,000; the idea does not depend on the length.)`,
  parse(raw): Parsed<In> {
    const method = raw['method'] ?? '';
    if (method.length > MAX) return err('method', `${String(method.length)} characters is over the limit of ${String(MAX)}.`);
    if (/[\r\n]/.test(method)) return err('method', 'The method name must be on one line.');
    return { ok: true, input: { method } };
  },
  oracle({ method }) {
    return method;
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const result = typeof v['result'] === 'string' ? v['result'] : '';
    return textViz([
      { label: 'method name', text: input.method },
      { label: 'call returned', text: result, done: Array.from({ length: result.length }, (_, k) => k) },
    ]);
  },
  brute: {
    name: 'Add the method just before calling it',
    idea: 'Take an empty object with no inherited methods and attach a function under the requested name that returns that name, then call it. It gives the right answer, but the object only knows names it was told about in advance: it is not really infinite.',
    watch: ['method', 'result'],
    listing: `function solve({ method }) {
  const obj = Object.create(null);
  obj[method] = function () { return method; };
  const result = obj[method]();
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates an empty object with no prototype at all.', 'A plain {} already has toString, constructor and __proto__ from Object.prototype, which would get in the way.', 'Object.create(null) makes an object that inherits nothing.', 'A Map of name to function avoids the clash too, but then obj[name]() no longer works.', 'Dictionaries keyed by arbitrary text.'),
      N(3, 'Attaches a function under the requested name that returns that name.', 'Calling obj[method]() must give back the method\'s own name.', 'The function closes over method, so it remembers which name it was made for.', 'This only works because the name is known before the call; a Proxy removes that need.', 'Adding a method to an object at run time.'),
      N(4, 'Calls the method and keeps what it returns.', 'This is the call the problem makes on the object.', 'obj[method] looks the function up by name; () calls it.', 'Calling it directly in the return line hides the result from the trace.', 'Calling a method whose name is held in a variable.'),
      N(5, 'Returns the value the call produced.', 'It should be exactly the method name, even when that name is empty.', 'result is a string.', 'Returning obj would hand back the object, not the answer.', 'Handing back a computed value.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Storing and looking up a property of L characters hashes the name once or twice; the object holds that one name.' },
  },
  optimal: {
    name: 'A Proxy that answers every name',
    idea: 'Wrap an empty object in a Proxy whose get trap runs for every property read. Whatever name is read, the trap returns a function that returns that name, so every possible method exists without being added first.',
    watch: ['method', 'result'],
    listing: `function solve({ method }) {
  const handler = { get: (target, name) => () => name };
  const obj = new Proxy({}, handler);
  const result = obj[method]();
  return result;
}`,
    notes: [
      header,
      N(2, 'Defines the handler with a get trap that turns any name into a method returning it.', 'Every property read on the proxy goes through get, including names that were never added.', 'get receives the target and the property name; it returns a new function that returns the name.', 'Checking for real properties on target first would let inherited names like toString leak through.', 'Proxies for mocks, logging, defaults and "method missing" behaviour.'),
      N(3, 'Wraps an empty object in a Proxy using that handler.', 'The proxy is the object the caller uses; the empty target only satisfies the Proxy constructor.', 'new Proxy(target, handler) routes operations on the proxy to the handler\'s traps.', 'A class cannot answer names it does not define; only a Proxy can intercept unknown names.', 'Intercepting property access on an object.'),
      N(4, 'Reads the method from the proxy and calls it, keeping the result.', 'The get trap supplies the function on the fly, so the call always succeeds.', 'obj[method] runs the trap; () calls the function it returned.', 'Splitting the read and the call over two lines shows the function, but it is not cloneable for the trace.', 'Calling a method whose name is held in a variable.'),
      N(5, 'Returns the value the call produced.', 'For every name, including the empty one and names like toString, it is the name itself.', 'result is the name string passed to the trap.', 'Returning obj would hand back the proxy, not the answer.', 'Handing back a computed value.'),
    ],
    complexity: { time: 'O(L)', space: 'O(1)', reason: 'Reading a property of L characters and calling the trap\'s function is constant work apart from handling the name itself; nothing is stored on the object.' },
  },
  teaching: {
    statement: 'Make an object on which you can call a method of any name at all, even one nobody defined, and the call returns that method\'s name as a string. Given a method name, call it on your object and return what it gives back.',
    inputFormat: 'method: any text on one line, possibly empty.',
    outputFormat: 'The returned string, shown in quotes so an empty string is visible.',
    intuition: 'Ordinary objects only know the methods put on them. To answer every possible name you need to intercept the lookup itself, and JavaScript\'s Proxy does exactly that with a get trap.',
    bruteForce: 'Attach a function under the requested name just before calling it. It works for one known name, but the object is not infinite: a name nobody prepared would fail.',
    optimal: 'A Proxy whose get trap returns () => name for every property name: every method exists without being defined. O(1) per call apart from the name itself.',
    edgeCases: ['An empty method name → the call returns the empty string.', 'Names that a plain object already has, such as toString or __proto__, must still return the name, not the built-in behaviour.', 'Names with spaces, digits or punctuation are still valid property names.'],
    mistakes: ['Using a plain {} as the target and checking it first, so toString returns "[object Object]".', 'Returning the name from get instead of a function, so calling it throws "is not a function".', 'Forgetting that property names arrive as strings even when they look like numbers.'],
    hints: ['Can an ordinary class answer a method name it never declared?', 'Which JavaScript feature lets you run code whenever any property is read?'],
    interview: 'Name the Proxy get trap, explain that it must return a function (the caller invokes the result), and mention the pitfalls of inherited names on a plain object.',
  },
  examples: [
    { name: 'An ordinary name', raw: { method: 'greet' }, why: 'The call greet() returns "greet".' },
    { name: 'Empty name', raw: { method: '' }, why: 'The smallest input: the method with an empty name returns the empty string.' },
    { name: 'A built-in name', raw: { method: 'toString' }, why: 'A plain object would answer with its own toString; this object must return "toString".' },
    { name: 'Spaces and symbols', raw: { method: 'save draft-2!' }, why: 'Any text is a valid property name when read with square brackets.' },
  ],
  generate(rand) {
    if (rand() < 0.25) return { method: TRICKY[randInt(rand, 0, TRICKY.length - 1)] ?? 'toString' };
    const len = randInt(rand, 0, rand() < 0.5 ? 4 : MAX);
    let s = '';
    for (let k = 0; k < len; k++) s += CHARS[randInt(rand, 0, CHARS.length - 1)] ?? 'a';
    return { method: s };
  },
});
