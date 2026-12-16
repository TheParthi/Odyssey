import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly str: string;
}

const MAX_LEN = 60;
const MAX_DEPTH = 4;

/** Nesting depth of a parsed JSON value (a primitive is 0). */
function depthOf(v: unknown): number {
  if (Array.isArray(v)) return 1 + Math.max(0, ...v.map(depthOf));
  if (v !== null && typeof v === 'object') return 1 + Math.max(0, ...Object.values(v as Record<string, unknown>).map(depthOf));
  return 0;
}

/** Every object key in a parsed JSON value. */
function keysOf(v: unknown): string[] {
  if (Array.isArray(v)) return v.flatMap(keysOf);
  if (v !== null && typeof v === 'object') return Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => [k, ...keysOf(x)]);
  return [];
}

/** The input text with the part already read shaded and the next character lit. */
function textPic(str: string, pos: number | null): Viz {
  const done = pos === null ? [] : Array.from({ length: Math.min(pos, str.length) }, (_, k) => k);
  return textViz([{ label: 'str', text: str, hot: pos === null ? [] : [pos], done }], 'read so far (shaded) and the next character (lit)');
}

const header = solveNote(
  'turns a JSON text into the value it describes (object, array, string, number, true, false or null) without calling JSON.parse',
  'str (the JSON text)',
  'Writing the reader by hand shows how nesting is tracked; JSON.parse would hide all of it.',
  'Parsers for configuration files, expression evaluators, and any text format with brackets inside brackets.',
);

export const convertJsonStringToObject = problem<In, unknown>({
  id: 'convert-json-string-to-object',
  title: 'Convert JSON String to Object',
  source: restCredit(850, 'Convert JSON String to Object', [
    tufPage('convert-json-string-to-object', 'Convert JSON String to Object'),
    doocs(2759, 'Convert JSON String to Object'),
    leetcode('convert-json-string-to-object', 2759, 'Convert JSON String to Object'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0850'],
  fields: [
    {
      name: 'str',
      label: 'JSON text',
      hint: `A valid JSON value, e.g. {"pen": [3, true], "ink": null}. Up to ${S(MAX_LEN)} characters, at most ${S(MAX_DEPTH)} levels of nesting, no backslash escapes.`,
    },
  ],
  limits: `1–${S(MAX_LEN)} characters of valid JSON, nesting at most ${S(MAX_DEPTH)} deep, strings without backslash escapes, no "__proto__" key. (The original allows texts up to 10⁵ characters; short ones keep every step readable.)`,
  parse(raw): Parsed<In> {
    const str = (raw['str'] ?? '').trim();
    if (str === '') return err('str', 'Enter a JSON value, for example [1, "two", {"three": 3}].');
    if (str.length > MAX_LEN) return err('str', `${S(str.length)} characters is over the limit of ${S(MAX_LEN)}.`);
    if (str.includes('\\')) return err('str', 'Backslash escapes are not supported here; write strings without \\.');
    if (/[\t\n\r]/.test(str)) return err('str', 'Write the JSON on one line, using plain spaces only.');
    let value: unknown;
    try {
      value = JSON.parse(str);
    } catch {
      return err('str', 'This is not valid JSON. Check quotes around keys and strings, commas between items and matching brackets.');
    }
    if (depthOf(value) > MAX_DEPTH) return err('str', `Nesting deeper than ${S(MAX_DEPTH)} levels is over the limit.`);
    if (keysOf(value).includes('__proto__')) return err('str', 'The key "__proto__" is not allowed here.');
    return { ok: true, input: { str } };
  },
  oracle({ str }) {
    return JSON.parse(str) as unknown;
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const rest = typeof v['t'] === 'string' ? v['t'] : typeof v['rest'] === 'string' ? v['rest'] : null;
    return textPic(input.str, rest === null ? null : input.str.length - rest.length);
  },
  brute: {
    name: 'Recursive descent on shrinking copies',
    idea: 'Write one reader per kind of value. Each reader takes the remaining text, reads one value from its front and returns the value together with the text left after it, as a new string. Objects and arrays call the value reader for every item. Copying the rest of the text at every step costs O(n) each time, so the whole read is O(n²).',
    watch: ['t', 'k', 'rest', 'key', 'v', 'arr', 'obj'],
    listing: `function solve({ str }) {
  function readValue(s) {
    const t = s.trimStart();
    if (t[0] === '{') {
      return readObject(t.slice(1));
    }
    if (t[0] === '[') {
      return readArray(t.slice(1));
    }
    if (t[0] === '"') {
      const end = t.indexOf('"', 1);
      return [t.slice(1, end), t.slice(end + 1)];
    }
    if (t.startsWith('true')) {
      return [true, t.slice(4)];
    }
    if (t.startsWith('false')) {
      return [false, t.slice(5)];
    }
    if (t.startsWith('null')) {
      return [null, t.slice(4)];
    }
    let k = 0;
    while (k < t.length && '0123456789.eE+-'.includes(t[k])) {
      k++;
    }
    return [Number(t.slice(0, k)), t.slice(k)];
  }
  function readArray(s) {
    const arr = [];
    let rest = s.trimStart();
    if (rest[0] === ']') {
      return [arr, rest.slice(1)];
    }
    while (true) {
      const [v, after] = readValue(rest);
      arr.push(v);
      rest = after.trimStart();
      if (rest[0] === ']') {
        return [arr, rest.slice(1)];
      }
      rest = rest.slice(1);
    }
  }
  function readObject(s) {
    const obj = {};
    let rest = s.trimStart();
    if (rest[0] === '}') {
      return [obj, rest.slice(1)];
    }
    while (true) {
      const [key, afterKey] = readValue(rest);
      const [v, after] = readValue(afterKey.trimStart().slice(1));
      obj[key] = v;
      rest = after.trimStart();
      if (rest[0] === '}') {
        return [obj, rest.slice(1)];
      }
      rest = rest.slice(1);
    }
  }
  return readValue(str)[0];
}`,
    notes: [
      header,
      N(2, 'Declares readValue, which reads one value from the front of a text.', 'Every place a value may appear (top level, array item, object value) needs the same reading.', 'It returns a pair: the value read and the text left after it.', 'Returning only the value would lose where the next item starts.', 'Recursive descent parsers: one function per grammar rule.'),
      N(3, 'Drops spaces from the front, keeping the rest in t.', 'JSON allows spaces between tokens; they carry no meaning.', 'trimStart makes a new string without leading white space.', 'Skipping spaces with an index would avoid the copy.', 'Tokenising text where blanks are separators only.'),
      N(4, 'Checks whether the value is an object.', 'A { always starts an object in JSON.', 'Looks only at the first character of t.', 'A regular expression test works but is heavier for one character.', 'Choosing a grammar rule by its first token.'),
      N(5, 'Reads the object from the text after the {.', 'readObject knows how to read pairs until the closing }.', 'Passes a copy of t without its first character.', 'Passing an index instead of a copy is what makes the faster version faster.', 'Handing a sub-rule its part of the text.'),
      N(7, 'Checks whether the value is an array.', 'A [ always starts an array.', 'Compares the first character with [.', 'Same choice as for objects: one-character dispatch.', 'Choosing a grammar rule by its first token.'),
      N(8, 'Reads the array from the text after the [.', 'readArray reads items until the closing ].', 'Passes the text without its first character.', 'An index would avoid copying the text.', 'Handing a sub-rule its part of the text.'),
      N(10, 'Checks whether the value is a string.', 'A double quote starts every JSON string.', 'Compares the first character with ".', 'Single quotes are not JSON, so they need no case.', 'Recognising a quoted token.'),
      N(11, 'Finds end, the closing quote of the string.', 'Without escapes, the next quote is the end of the string.', 'indexOf searches from position 1, after the opening quote.', 'Escaped quotes would need a character-by-character scan instead.', 'Reading delimited tokens.'),
      N(12, 'Returns the text between the quotes and the text after them.', 'The string value is complete; the caller continues after it.', 'Two slices: the inside and the rest.', 'Returning the end position instead would avoid a copy.', 'Finishing a token and passing on the remainder.'),
      N(14, 'Checks whether the text starts with true.', 'true is one of the three JSON literals.', 'startsWith compares the first four characters.', 'Checking only t[0] === "t" works because valid JSON allows nothing else there.', 'Matching keywords.'),
      N(15, 'Returns true and the text after the four letters.', 'The literal is fully read.', 'slice(4) skips t, r, u, e.', 'A table of literals would avoid three similar branches.', 'Consuming a keyword.'),
      N(17, 'Checks whether the text starts with false.', 'false is the second JSON literal.', 'startsWith compares five characters.', 'A table of literals would merge these checks.', 'Matching keywords.'),
      N(18, 'Returns false and the text after the five letters.', 'The literal is fully read.', 'slice(5) skips f, a, l, s, e.', 'Returning the length used would avoid the copy.', 'Consuming a keyword.'),
      N(20, 'Checks whether the text starts with null.', 'null is the third JSON literal.', 'startsWith compares four characters.', 'Anything left after this must be a number in valid JSON.', 'Matching keywords.'),
      N(21, 'Returns null and the text after the four letters.', 'The literal is fully read.', 'slice(4) skips n, u, l, l.', 'Same pattern as true and false.', 'Consuming a keyword.'),
      N(23, 'Starts k, the length of the number, at 0.', 'Only a number is left; its characters must be counted.', 'k will stop at the first character that cannot be part of a number.', 'A regular expression match would find the length in one call.', 'Scanning a token of unknown length.'),
      N(24, 'Keeps going while the character can belong to a number.', 'JSON numbers use digits, a sign, a point and an exponent.', 'includes tests the character against the allowed set.', 'A strict grammar check is unnecessary because the input is valid JSON.', 'Reading numeric tokens.'),
      N(25, 'Moves k one character further.', 'This character is part of the number.', 'k increases by one with ++.', 'Collecting characters into a new string would also work, more slowly.', 'Advancing over a token.'),
      N(27, 'Returns the number and the text after it.', 'Number converts the digits; the rest goes back to the caller.', 'slice(0, k) is the number text, slice(k) is what follows.', 'Building the value digit by digit by hand is possible but gains nothing.', 'Converting a numeric token.'),
      N(29, 'Declares readArray, which reads items up to the closing ].', 'Arrays repeat "value, value, ..." until a ].', 'It returns the finished array and the text after the ].', 'One combined function with flags would be harder to follow.', 'Grammar rules for lists.'),
      N(30, 'Makes arr, the array being filled.', 'Items are added as they are read.', 'An empty array literal.', 'Collecting into a string first would need a second parse.', 'Building a container while reading.'),
      N(31, 'Drops leading spaces, keeping the text in rest.', 'The first item or the ] may be preceded by spaces.', 'trimStart copies the text without them.', 'An index skip would avoid the copy.', 'Ignoring separators.'),
      N(32, 'Checks for an empty array.', 'If ] comes first there are no items at all.', 'Compares the first character with ].', 'Without this check the loop would try to read a value from "]".', 'Handling the empty-list case first.'),
      N(33, 'Returns the empty array and the text after the ].', 'Nothing more belongs to this array.', 'slice(1) skips the ].', 'Returning before the loop keeps the loop simple.', 'Early return for an empty container.'),
      N(35, 'Repeats once per item until a ] ends the array.', 'The number of items is not known in advance.', 'The loop is left only by the return inside it.', 'A loop condition on rest[0] would need a read before the loop too.', 'Reading lists of unknown length.'),
      N(36, 'Reads one item into v and the text after it into after.', 'Any value can be an item, so readValue handles it, nesting included.', 'Destructures the pair readValue returns.', 'A global position would avoid passing text around.', 'Recursing into a sub-value.'),
      N(37, 'Appends the item to arr.', 'Items keep the order in which they appear.', 'push adds v at the end.', 'Building and concatenating arrays would copy more.', 'Collecting results in order.'),
      N(38, 'Drops spaces after the item, keeping the text in rest.', 'A , or ] comes next, possibly after spaces.', 'trimStart copies the text without them.', 'An index skip would avoid the copy.', 'Ignoring separators.'),
      N(39, 'Checks whether the array ends here.', 'A ] means there are no more items.', 'Compares the first character with ].', 'Checking for a comma instead works the same with the branches swapped.', 'Detecting the end of a list.'),
      N(40, 'Returns the finished array and the text after the ].', 'The caller continues after this array.', 'slice(1) skips the ].', 'Returning an index would avoid the copy.', 'Finishing a container.'),
      N(42, 'Skips the comma before the next item.', 'In valid JSON the only other thing here is a comma.', 'slice(1) drops it.', 'Checking that it really is a comma would add validation the input does not need.', 'Consuming separators.'),
      N(45, 'Declares readObject, which reads key-value pairs up to the closing }.', 'Objects repeat "key: value, ..." until a }.', 'It returns the finished object and the text after the }.', 'Reusing readArray for pairs would mix two different grammars.', 'Grammar rules for records.'),
      N(46, 'Makes obj, the object being filled.', 'Pairs are added as they are read.', 'An empty object literal.', 'A Map would also work, but the problem asks for a plain object.', 'Building a container while reading.'),
      N(47, 'Drops leading spaces, keeping the text in rest.', 'The first key or the } may follow spaces.', 'trimStart copies the text without them.', 'An index skip would avoid the copy.', 'Ignoring separators.'),
      N(48, 'Checks for an empty object.', 'If } comes first there are no pairs.', 'Compares the first character with }.', 'Without this check the loop would try to read a key from "}".', 'Handling the empty-record case first.'),
      N(49, 'Returns the empty object and the text after the }.', 'Nothing more belongs to this object.', 'slice(1) skips the }.', 'Returning before the loop keeps the loop simple.', 'Early return for an empty container.'),
      N(51, 'Repeats once per pair until a } ends the object.', 'The number of pairs is not known in advance.', 'The loop is left only by the return inside it.', 'A condition on rest[0] would need an extra read before the loop.', 'Reading records of unknown length.'),
      N(52, 'Reads the key into key and the text after it into afterKey.', 'Every key is a JSON string, so readValue reads it.', 'Destructures the pair readValue returns.', 'A dedicated string reader would be a little faster.', 'Reading the name half of a pair.'),
      N(53, 'Reads the value into v, after skipping spaces and the colon.', 'The colon separates key from value and carries no data.', 'trimStart, then slice(1) drops the colon, then readValue reads the value.', 'Checking that the colon is really there would add validation the input does not need.', 'Reading the value half of a pair.'),
      N(54, 'Stores the pair in obj.', 'The key names where the value goes; a repeated key keeps the last value.', 'obj[key] = v sets an own property.', 'Object.assign would do the same with more ceremony.', 'Filling a record.'),
      N(55, 'Drops spaces after the value, keeping the text in rest.', 'A , or } comes next, possibly after spaces.', 'trimStart copies the text without them.', 'An index skip would avoid the copy.', 'Ignoring separators.'),
      N(56, 'Checks whether the object ends here.', 'A } means there are no more pairs.', 'Compares the first character with }.', 'Checking for a comma instead is equivalent.', 'Detecting the end of a record.'),
      N(57, 'Returns the finished object and the text after the }.', 'The caller continues after this object.', 'slice(1) skips the }.', 'Returning an index would avoid the copy.', 'Finishing a container.'),
      N(59, 'Skips the comma before the next pair.', 'In valid JSON the only other thing here is a comma.', 'slice(1) drops it.', 'Validating it would add checks the input does not need.', 'Consuming separators.'),
      N(62, 'Reads the whole text as one value and returns that value.', 'A JSON text is exactly one value; the leftover text is empty.', '[0] takes the value out of the pair.', 'Checking that the leftover is empty would catch trailing junk.', 'The entry point of a recursive descent parser.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n·d)', reason: 'Every token makes a new copy of the remaining text, up to n characters each time. Each of the d levels of nesting keeps its own copy alive, so memory is up to d copies of n characters.' },
  },
  optimal: {
    name: 'One pass with a stack of open containers',
    idea: 'Read the text once, left to right, with an index. Every { or [ pushes a new empty container on a stack; every } or ] pops the finished one and attaches it to the container below (or makes it the result). Strings, numbers and literals are attached to the container on top: pushed onto an array, or stored under the waiting key of an object. Each character is handled a constant number of times: O(n).',
    watch: ['i', 'c', 'j', 'stack', 'result'],
    pic(v, input) {
      const frames = Array.isArray(v['stack']) ? (v['stack'] as unknown[]) : [];
      const shown = frames.map((f) => {
        if (f === null || typeof f !== 'object') return '?';
        const box = (f as Record<string, unknown>)['box'];
        const key = (f as Record<string, unknown>)['key'];
        return `${JSON.stringify(box)}${typeof key === 'string' ? ` waiting for "${key}"` : ''}`;
      });
      const at = typeof v['i'] === 'number' && v['i'] < input.str.length ? v['i'] : null;
      return { kind: 'stack', tokens: input.str.split(''), at, stack: shown, output: input.str.split('').map(() => '') };
    },
    listing: `function solve({ str }) {
  const stack = [];
  let result = null;
  let i = 0;
  let j = 0;
  let c = '';
  function attach(v) {
    if (stack.length === 0) {
      result = v;
    } else if (Array.isArray(stack[stack.length - 1].box)) {
      stack[stack.length - 1].box.push(v);
    } else {
      stack[stack.length - 1].box[stack[stack.length - 1].key] = v;
      stack[stack.length - 1].key = null;
    }
  }
  while (i < str.length) {
    c = str[i];
    if (c === '{') {
      stack.push({ box: {}, key: null });
      i++;
    } else if (c === '[') {
      stack.push({ box: [], key: null });
      i++;
    } else if (c === '}' || c === ']') {
      attach(stack.pop().box);
      i++;
    } else if (c === '"') {
      j = str.indexOf('"', i + 1);
      if (stack.length > 0 && !Array.isArray(stack[stack.length - 1].box) && stack[stack.length - 1].key === null) {
        stack[stack.length - 1].key = str.slice(i + 1, j);
      } else {
        attach(str.slice(i + 1, j));
      }
      i = j + 1;
    } else if (c === 't') {
      attach(true);
      i += 4;
    } else if (c === 'f') {
      attach(false);
      i += 5;
    } else if (c === 'n') {
      attach(null);
      i += 4;
    } else if (c === '-' || (c >= '0' && c <= '9')) {
      j = i + 1;
      while (j < str.length && '0123456789.eE+-'.includes(str[j])) {
        j++;
      }
      attach(Number(str.slice(i, j)));
      i = j;
    } else {
      i++;
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Makes stack, the containers that are open but not yet closed.', 'Nesting means the most recently opened container must close first, which is exactly a stack.', 'Each entry is { box, key }: the object or array being filled, and an object key waiting for its value.', 'Recursion keeps the same information on the call stack instead.', 'Matching nested brackets of any kind.'),
      N(3, 'Starts result at null; the finished top-level value goes here.', 'The outermost value has no container to attach to.', 'attach stores into result when the stack is empty.', 'Returning from inside the loop would need the loop to know when the text ends.', 'Holding the final output of a stack-based parser.'),
      N(4, 'Sets i, the reading position, to the first character.', 'The text is read once from left to right.', 'i only ever moves forward.', 'Slicing off read text, as the brute force does, costs a copy each time.', 'Single-pass scanners.'),
      N(5, 'Declares j, a helper position for the end of a token.', 'Strings and numbers span several characters; j finds where they stop.', 'Set fresh for each such token.', 'A separate loop variable per token kind would add names without adding meaning.', 'Measuring tokens of unknown length.'),
      N(6, 'Declares c, the character under i.', 'Every decision depends on what this character is.', 'Updated at the start of every pass.', 'Writing str[i] everywhere would be harder to read.', 'Character-driven dispatch in a scanner.'),
      N(7, 'Declares attach, which puts a finished value where it belongs.', 'Every kind of value is placed by the same rule, so it lives in one helper.', 'It looks at the top of the stack to decide.', 'Repeating the placement code in every branch would triple the listing.', 'Shared "emit" step of a parser.'),
      N(8, 'Checks whether no container is open.', 'Then the value is the whole JSON text.', 'An empty stack means top level.', 'A sentinel container at the bottom would remove this case.', 'Telling top-level values from nested ones.'),
      N(9, 'Stores the value as the result.', 'It is the outermost value.', 'A plain assignment.', 'A sentinel array holding one item would do the same indirectly.', 'Producing the final output.'),
      N(10, 'Checks whether the open container on top is an array.', 'Arrays take values in order; objects need a key.', 'Array.isArray on the top entry\'s box.', 'Storing a kind tag in the frame would work too.', 'Placing a value into the right kind of container.'),
      N(11, 'Appends the value to that array.', 'Array items keep their order.', 'push on the top box.', 'Tracking an index per array would also work.', 'Filling a list while reading.'),
      N(13, 'Stores the value in the object under the waiting key.', 'The key was read just before the colon; this is its value.', 'Assigns into the top box at the key the frame remembers.', 'Keeping a separate stack of keys works but must stay in step with the containers.', 'Filling a record while reading.'),
      N(14, 'Clears the waiting key.', 'The next string inside this object will be a new key, not a value.', 'Sets the frame\'s key back to null.', 'Toggling a "expect key" flag says the same thing.', 'Resetting parser state after a pair.'),
      N(17, 'Keeps going until every character has been read.', 'Valid JSON ends exactly when the last container closes.', 'i is compared with the length of the text each pass.', 'Stopping when the stack empties would miss a top-level number like 42.', 'The main loop of a scanner.'),
      N(18, 'Reads the character at i into c.', 'The branches below dispatch on it.', 'Indexes the string once.', 'charAt(i) is the same thing.', 'Fetching the next input symbol.'),
      N(19, 'Checks for an opening brace.', 'A { opens a new object.', 'Compares c with {.', 'A lookup table of handlers would replace the chain, at some cost to clarity.', 'Recognising the start of a container.'),
      N(20, 'Pushes a new empty object with no waiting key.', 'It stays on top until its } arrives, collecting its pairs.', 'push adds a frame { box: {}, key: null }.', 'Creating the object only when it closes would need its pairs stored elsewhere.', 'Opening a nested container.'),
      N(21, 'Moves past the brace.', 'The brace is fully handled.', 'i increases by one with ++.', 'Moving i once at the bottom of the loop would not suit tokens of different lengths.', 'Advancing a scanner.'),
      N(22, 'Checks for an opening bracket.', 'A [ opens a new array.', 'Compares c with [.', 'Same dispatch as for objects.', 'Recognising the start of a container.'),
      N(23, 'Pushes a new empty array.', 'It stays on top until its ] arrives, collecting its items.', 'push adds a frame { box: [], key: null }.', 'The key field is unused for arrays but keeps every frame the same shape.', 'Opening a nested container.'),
      N(24, 'Moves past the bracket.', 'The bracket is fully handled.', 'i increases by one with ++.', 'Same reason as for the brace.', 'Advancing a scanner.'),
      N(25, 'Checks for a closing brace or bracket.', 'It ends the container on top of the stack.', 'Either character closes; valid JSON guarantees it matches.', 'Checking the match would add validation the input does not need.', 'Recognising the end of a container.'),
      N(26, 'Pops the finished container and attaches it to its parent.', 'A finished container is just a value for the one below it.', 'stack.pop() removes the top frame; its box goes to attach.', 'Attaching the container when it opens works too, since objects are shared references.', 'Closing a nested container.'),
      N(27, 'Moves past the closing character.', 'It is fully handled.', 'i increases by one with ++.', 'Same reason as before.', 'Advancing a scanner.'),
      N(28, 'Checks for a double quote.', 'A string starts here, either an object key or a value.', 'Compares c with ".', 'Single quotes are not JSON and need no case.', 'Recognising a quoted token.'),
      N(29, 'Finds j, the position of the closing quote.', 'Without escapes, the next quote ends the string.', 'indexOf searches from just after the opening quote.', 'A character loop would be needed if escapes were allowed.', 'Reading delimited tokens.'),
      N(30, 'Checks whether this string is an object key.', 'Inside an object with no key waiting, the next string is the key.', 'Three tests: a container is open, it is not an array, and it has no waiting key.', 'Watching for the colon instead would need a look-ahead.', 'Telling keys from values in a pair grammar.'),
      N(31, 'Stores the string as the waiting key.', 'Its value will come after the colon.', 'slice takes the text between the quotes.', 'A separate key stack would need to stay in step with the containers.', 'Remembering half of a pair.'),
      N(33, 'Attaches the string as a value.', 'It is an array item, an object value, or the whole text.', 'slice takes the text between the quotes.', 'Same placement rule as every other value.', 'Emitting a parsed token.'),
      N(35, 'Moves i past the closing quote.', 'The whole string has been read.', 'i jumps to j + 1.', 'Walking character by character would be slower and longer.', 'Skipping over a token.'),
      N(36, 'Checks for the start of true.', 'In valid JSON a t here can only begin true.', 'Compares c with t.', 'Checking all four letters would add validation the input does not need.', 'Matching keywords.'),
      N(37, 'Attaches the value true.', 'It belongs to the container on top, or is the whole text.', 'attach places it.', 'Same placement rule as every other value.', 'Emitting a parsed token.'),
      N(38, 'Moves past the four letters of true.', 'The literal is fully read.', 'i increases by 4 with +=.', 'Looping over the letters gains nothing for a fixed word.', 'Consuming a keyword.'),
      N(39, 'Checks for the start of false.', 'In valid JSON an f here can only begin false.', 'Compares c with f.', 'Checking all letters would add validation the input does not need.', 'Matching keywords.'),
      N(40, 'Attaches the value false.', 'It belongs to the container on top, or is the whole text.', 'attach places it.', 'Same placement rule as every other value.', 'Emitting a parsed token.'),
      N(41, 'Moves past the five letters of false.', 'The literal is fully read.', 'i increases by 5 with +=.', 'A lookup of word lengths would serve several literals.', 'Consuming a keyword.'),
      N(42, 'Checks for the start of null.', 'In valid JSON an n here can only begin null.', 'Compares c with n.', 'Checking all letters would add validation the input does not need.', 'Matching keywords.'),
      N(43, 'Attaches the value null.', 'null is a real value and must be stored, not skipped.', 'attach places it.', 'Skipping it would drop array items and object keys.', 'Emitting a parsed token.'),
      N(44, 'Moves past the four letters of null.', 'The literal is fully read.', 'i increases by 4 with +=.', 'Same as for true.', 'Consuming a keyword.'),
      N(45, 'Checks for the start of a number.', 'Numbers begin with a minus sign or a digit.', 'Compares c with - and with the range 0 to 9.', 'A regular expression would do the same test.', 'Recognising numeric tokens.'),
      N(46, 'Starts j just after the first character of the number.', 'j will stop at the first character that cannot be part of it.', 'j is set to i + 1 directly.', 'Counting a length instead of an end position is equivalent.', 'Scanning a token of unknown length.'),
      N(47, 'Keeps going while the character can belong to a number.', 'Digits, a point, an exponent and signs make up JSON numbers.', 'includes tests the character against the allowed set.', 'A strict grammar check is unnecessary for valid input.', 'Reading numeric tokens.'),
      N(48, 'Moves j one character further.', 'This character is part of the number.', 'j increases by one with ++.', 'Building the number digit by digit is possible but gains nothing.', 'Advancing over a token.'),
      N(50, 'Converts the characters to a number and attaches it.', 'The number is complete.', 'Number reads the slice from i to j.', 'parseFloat would accept the same text.', 'Emitting a parsed token.'),
      N(51, 'Moves i to the first character after the number.', 'Reading continues from there.', 'i is set to j, skipping the digits.', 'Walking one character at a time would repeat the scan.', 'Skipping over a token.'),
      N(53, 'Skips a space, comma or colon.', 'Separators only mark where tokens end; the stack already knows the structure.', 'i increases by one with ++.', 'Checking each separator explicitly would add branches with no new effect.', 'Ignoring punctuation in a stack-driven parser.'),
      N(56, 'Returns the finished value.', 'Every container has closed and the top-level value is in result.', 'result is returned as is.', 'Returning the stack would expose the parser\'s working state.', 'The end of a stack-based parser.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'i only moves forward and each character is looked at a constant number of times; the stack holds at most one frame per level of nesting, and the result itself takes O(n).' },
  },
  teaching: {
    statement: 'You are given a text that is valid JSON. Build the value it describes: objects become plain objects, arrays become arrays, and strings, numbers, true, false and null become the matching values. Do it by reading the text yourself, without the built-in JSON.parse.',
    inputFormat: 'str: one line of valid JSON (no backslash escapes in this version).',
    outputFormat: 'The value built from the text, printed back as compact JSON so two answers can be compared exactly.',
    intuition: 'JSON is nesting: containers inside containers. The container opened last is always the first to close, which is a stack. Keep the open containers on a stack and put every finished value into whatever is on top.',
    bruteForce: 'Recursive descent where every reader returns the value and a fresh copy of the text left over. Easy to write, but the copies make it O(n²).',
    optimal: 'One left-to-right pass with an index and a stack of open containers; each value is attached to the top container when it is finished. O(n) time and O(n) memory.',
    edgeCases: ['A bare value at the top level, such as 42 or "hi", with no container at all.', 'Empty containers: {} and [] must come back empty, not missing.', 'null inside an array or as an object value must be kept, not dropped.', 'Negative and decimal numbers, such as -7 and 2.5.', 'Spaces between tokens carry no meaning and must be skipped.'],
    mistakes: ['Treating every string inside an object as a value, so keys and values get mixed up.', 'Dropping null values because they look like "nothing".', 'Stopping when the stack becomes empty, which misses a top-level number.', 'Forgetting to skip spaces after a colon or a comma.'],
    hints: ['When a } arrives, which container does it close?', 'Inside an object, how can you tell whether the next string is a key or a value?'],
    interview: 'Ask whether escapes and unicode matter and whether the input is guaranteed valid. Describe the grammar (value, object, array, literal), then either recursive descent with a shared index or an explicit stack; both are O(n). Mention that copying the rest of the text at every step quietly makes it O(n²).',
  },
  examples: [
    { name: 'Nested object and array', raw: { str: '{"box": [4, -2.5, {"lid": true}], "tag": "red", "x": null}' }, why: 'Every kind of value appears, with an object inside an array inside an object.' },
    { name: 'Bare number', raw: { str: '73' }, why: 'A top-level value with no container: the stack stays empty the whole time.' },
    { name: 'Empty containers and false', raw: { str: '[[], {}, false, "ok"]' }, why: 'Empty array and empty object close right after they open; false and a string are array items.' },
    { name: 'Spaces everywhere', raw: { str: '{ "a" : 1 , "b" : [ null ] }' }, why: 'Spaces before and after every token are skipped; null inside an array is kept.' },
  ],
  generate(rand) {
    const words = ['ok', 'hi', 'sun', 'red', 'go', ''];
    const keys = ['a', 'b', 'c', 'id', 'n', 'tag'];
    const gen = (depth: number): unknown => {
      const r = rand();
      if (depth < 3 && r < 0.2) return Array.from({ length: randInt(rand, 0, 3) }, () => gen(depth + 1));
      if (depth < 3 && r < 0.4) return Object.fromEntries(Array.from({ length: randInt(rand, 0, 3) }, () => [keys[randInt(rand, 0, keys.length - 1)] ?? 'a', gen(depth + 1)]));
      if (r < 0.6) return randInt(rand, -60, 60) / (rand() < 0.2 ? 4 : 1);
      if (r < 0.8) return words[randInt(rand, 0, words.length - 1)] ?? 'ok';
      return [true, false, null][randInt(rand, 0, 2)] ?? null;
    };
    for (;;) {
      const text = JSON.stringify(gen(0));
      const spaced = rand() < 0.3 ? text.replace(/([,:])/g, '$1 ') : text;
      if (spaced.length <= MAX_LEN) return { str: spaced };
    }
  },
});
