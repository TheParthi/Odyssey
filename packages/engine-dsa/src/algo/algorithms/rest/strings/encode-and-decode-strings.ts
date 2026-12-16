import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, gfg, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly strs: string[];
}

const MAX_ITEMS = 5;
const MAX_LEN = 12;
const MAX_TOTAL = 24;

const header = solveNote(
  'encodes the list of strings into one string with a Codec, decodes it again, and returns the decoded list (which must equal the input)',
  'strs, the list of strings to send',
  'The problem asks for a class with encode and decode; solve only drives one round trip so the result can be checked.',
  'Sending a list over a channel that carries one string: a socket, a file line, a cookie, a URL field.',
);

function pic(v: Readonly<Record<string, unknown>>): Viz {
  const encoded = typeof v['encoded'] === 'string' ? v['encoded'] : typeof v['out'] === 'string' ? v['out'] : '';
  const hot: number[] = [];
  const i = v['i'];
  const j = v['j'];
  if (typeof i === 'number' && i < encoded.length) hot.push(i);
  if (typeof j === 'number' && j < encoded.length && j !== i) hot.push(j);
  const rows = [{ label: typeof v['encoded'] === 'string' ? 'encoded' : 'encoding so far', text: encoded, hot }];
  const piece = v['piece'];
  const k = v['k'];
  if (typeof piece === 'string') rows.push({ label: 'piece', text: piece, hot: typeof k === 'number' ? [k, k + 1, k + 2].filter((x) => x < piece.length) : [] });
  if (typeof v['word'] === 'string') rows.push({ label: 'word so far', text: v['word'], hot: [] });
  const parts = Array.isArray(v['parts']) ? (v['parts'] as unknown[]).map((p) => JSON.stringify(p)).join(' ') : '';
  if (parts !== '') rows.push({ label: 'decoded', text: parts, hot: [] });
  return textViz(rows, 'the characters being read are lit');
}

/** Printable ASCII only (space to tilde), so every character can be shown in a cell. */
const PRINTABLE = /^[\x20-\x7e]*$/;

export const encodeAndDecodeStrings = problem<In, string[]>({
  id: 'encode-and-decode-strings',
  title: 'Encode and Decode Strings',
  source: restCredit(126, 'Encode and Decode Strings', [
    tufPage('encode-and-decode-strings', 'Encode and Decode Strings'),
    doocs(271, 'Encode and Decode Strings'),
    gfg('encode-and-decode-strings', 'Encode and Decode Strings'),
    leetcode('encode-and-decode-strings', 271, 'Encode and Decode Strings'),
  ]),
  family: 'string',
  catalogueIds: ['t0126'],
  fields: [
    {
      name: 'strs',
      label: 'Strings (JSON list)',
      hint: `A JSON list of strings, for example ["ab", "", "x#1"]. 1 to ${S(MAX_ITEMS)} strings of up to ${S(MAX_LEN)} printable characters, ${S(MAX_TOTAL)} characters in all.`,
    },
  ],
  limits: `1–${S(MAX_ITEMS)} strings, each 0–${S(MAX_LEN)} printable ASCII characters, at most ${S(MAX_TOTAL)} characters in total. (The original allows 200 strings of up to 200 characters from all 256 ASCII codes; printable ones keep every cell visible.)`,
  parse(raw): Parsed<In> {
    const text = (raw['strs'] ?? '').trim();
    if (text === '') return err('strs', 'Enter a JSON list of strings, for example ["ab", "", "x#1"].');
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      return err('strs', 'That is not valid JSON. Write a list like ["ab", "", "x#1"], with double quotes around each string.');
    }
    if (!Array.isArray(value)) return err('strs', 'The input must be a JSON list (square brackets) of strings.');
    const items: string[] = [];
    for (const item of value as unknown[]) {
      if (typeof item !== 'string') return err('strs', `Every item must be a string in double quotes; ${JSON.stringify(item)} is not.`);
      if (item.length > MAX_LEN) return err('strs', `"${item}" has ${S(item.length)} characters; the limit is ${S(MAX_LEN)}.`);
      if (!PRINTABLE.test(item)) return err('strs', `"${item}" contains a character outside printable ASCII (space to ~).`);
      items.push(item);
    }
    if (items.length < 1) return err('strs', 'Enter at least one string (it may be empty: [""]).');
    if (items.length > MAX_ITEMS) return err('strs', `${S(items.length)} strings is over the limit of ${S(MAX_ITEMS)}.`);
    const total = items.reduce((sum, item) => sum + item.length, 0);
    if (total > MAX_TOTAL) return err('strs', `${S(total)} characters in all is over the limit of ${S(MAX_TOTAL)}.`);
    return { ok: true, input: { strs: items } };
  },
  oracle({ strs }) {
    return JSON.parse(JSON.stringify(strs)) as string[];
  },
  format: (o) => JSON.stringify(o),
  pic,
  brute: {
    name: 'Spell every character as a 3-digit code',
    idea: 'Write each character as its character code padded to three digits, and end each string with "|". The encoded text only ever contains digits and "|", so "|" can never be confused with data. Simple and safe, but the message grows to three times the size and cannot be read by eye.',
    watch: ['item', 'ch', 'out', 'codec', 'encoded', 'piece', 'k', 'word', 'parts'],
    listing: `function solve({ strs }) {
  class Codec {
    encode(list) {
      let out = '';
      for (const item of list) {
        for (const ch of item) {
          out += String(ch.charCodeAt(0)).padStart(3, '0');
        }
        out += '|';
      }
      return out;
    }
    decode(text) {
      const parts = [];
      for (const piece of text.split('|').slice(0, -1)) {
        let word = '';
        for (let k = 0; k < piece.length; k += 3) {
          word += String.fromCharCode(Number(piece.slice(k, k + 3)));
        }
        parts.push(word);
      }
      return parts;
    }
  }
  const codec = new Codec();
  const encoded = codec.encode(strs);
  return codec.decode(encoded);
}`,
    notes: [
      header,
      N(2, 'Declares the Codec class with its two methods.', 'The problem is posed as a design task: one side encodes, the other side decodes.', 'A class body holding only the encode and decode methods; it keeps no state.', 'Two plain functions would do the same; the class matches the interface the problem asks for.', 'Designing a serialiser with a matching parser.'),
      N(3, 'Starts encode, which turns the list into one string.', 'The sender calls it before transmitting.', 'It receives the list and returns the encoded text.', 'JSON.stringify would also work, but the point is to design the format yourself.', 'The writing half of a serialisation format.'),
      N(4, 'Starts the encoded text as an empty string.', 'Each character and each end marker is appended to it.', 'A string that grows by concatenation.', 'Collecting pieces in an array and joining once is faster for long inputs.', 'Building output piece by piece.'),
      N(5, 'Takes each string of the list in order.', 'The order of the strings must survive the round trip.', 'for…of over the list.', 'An index loop is the same.', 'Serialising a list item by item.'),
      N(6, 'Takes each character of the current string.', 'Every character is written as a fixed-width code.', 'for…of over a string visits its characters.', 'Splitting the string into an array first does the same.', 'Processing text one character at a time.'),
      N(7, 'Appends the character code, padded to three digits.', 'Fixed width means the decoder knows where each code ends without any separator.', 'charCodeAt gives 0–255 for ASCII; padStart adds leading zeros, so "A" becomes 065.', 'Two hex digits per character would be shorter and equally safe.', 'Fixed-width encoding.'),
      N(9, 'Appends "|" to end the current string.', 'Codes are only digits, so "|" can never appear inside one and is a safe end marker. An empty string becomes just "|".', 'One character appended after each string.', 'Using "|" as a separator between strings would lose the difference between [] and [""].', 'Terminating records with a reserved symbol.'),
      N(11, 'Returns the finished encoded text.', 'This single string is what travels.', 'out holds codes and markers for every string.', 'Returning an array would defeat the purpose.', 'The end of a serialiser.'),
      N(13, 'Starts decode, which rebuilds the list from the text.', 'The receiver calls it on the text it got.', 'It receives one string and returns the list.', 'A generic parser would be heavier than needed.', 'The reading half of a serialisation format.'),
      N(14, 'Creates the list to rebuild.', 'Decoded strings are added in their original order.', 'An empty array that grows with push.', 'Preallocating is impossible: the count is not stored.', 'Collecting parsed records.'),
      N(15, 'Cuts the text at every "|" and drops the empty piece after the last one.', 'Each string ended with "|", so splitting gives one piece per string plus a final empty piece.', 'split("|") then slice(0, -1) removes the last element.', 'Scanning for "|" by hand does the same with an index.', 'Splitting terminated records.'),
      N(16, 'Starts the string being rebuilt from this piece.', 'The piece holds this string\'s codes, three digits each.', 'An empty string that grows.', 'Building an array of characters and joining is also fine.', 'Rebuilding a record field by field.'),
      N(17, 'Steps through the piece three digits at a time.', 'Each character took exactly three digits.', 'k grows by 3 until the end of the piece.', 'A regular expression /.{3}/g could cut the piece too.', 'Reading fixed-width fields.'),
      N(18, 'Turns three digits back into their character and appends it.', 'This undoes what encode did for one character.', 'Number parses the digits (leading zeros are fine); fromCharCode maps the code back.', 'parseInt(…, 10) does the same parse.', 'Decoding a fixed-width field.'),
      N(20, 'Adds the rebuilt string to the list.', 'One piece produced one original string, possibly empty.', 'push appends it at the end.', 'unshift would reverse the order.', 'Collecting parsed records.'),
      N(22, 'Returns the decoded list.', 'It should equal the list that was encoded.', 'parts holds every rebuilt string.', 'Nothing simpler.', 'The end of a parser.'),
      N(25, 'Creates a Codec to use.', 'encode and decode are methods, so an instance is needed.', 'new Codec() with no fields.', 'Static methods would avoid the instance.', 'Using a stateless helper object.'),
      N(26, 'Encodes the input list into one string.', 'This is what would be sent over the wire.', 'Calls encode with strs.', 'Nothing simpler.', 'The sending side of a round trip.'),
      N(27, 'Decodes the text and returns the list.', 'If the format is right, this equals strs exactly.', 'Calls decode with the encoded text.', 'Comparing with strs inside solve would hide the result.', 'The receiving side of a round trip.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every character is written and read once, for n characters in total; the encoded text is about 3n characters long.' },
  },
  optimal: {
    name: 'Length prefix: write the length, a "#", then the string',
    idea: 'Before each string write its length and a "#". The decoder reads digits up to the first "#", which tells it exactly how many characters to copy next, so whatever the string contains (even "#" or digits) is copied blindly. The message grows only by a few characters per string.',
    watch: ['item', 'out', 'codec', 'encoded', 'i', 'j', 'len', 'parts'],
    listing: `function solve({ strs }) {
  class Codec {
    encode(list) {
      let out = '';
      for (const item of list) {
        out += item.length + '#' + item;
      }
      return out;
    }
    decode(text) {
      const parts = [];
      let i = 0;
      while (i < text.length) {
        let j = i;
        while (text[j] !== '#') {
          j++;
        }
        const len = Number(text.slice(i, j));
        parts.push(text.slice(j + 1, j + 1 + len));
        i = j + 1 + len;
      }
      return parts;
    }
  }
  const codec = new Codec();
  const encoded = codec.encode(strs);
  return codec.decode(encoded);
}`,
    notes: [
      header,
      N(2, 'Declares the Codec class with its two methods.', 'The problem is posed as a design task: one side encodes, the other decodes.', 'A class body holding only the encode and decode methods; it keeps no state.', 'Two plain functions would do the same; the class matches the interface asked for.', 'Designing a serialiser with a matching parser.'),
      N(3, 'Starts encode, which turns the list into one string.', 'The sender calls it before transmitting.', 'It receives the list and returns the encoded text.', 'Escaping special characters is the other classic design; a length prefix needs no escaping.', 'The writing half of a serialisation format.'),
      N(4, 'Starts the encoded text as an empty string.', 'Each length header and each string is appended to it.', 'A string that grows by concatenation.', 'Collecting pieces in an array and joining once is faster for long inputs.', 'Building output piece by piece.'),
      N(5, 'Takes each string of the list in order.', 'The order of the strings must survive the round trip.', 'for…of over the list.', 'An index loop is the same.', 'Serialising a list item by item.'),
      N(6, 'Appends the length, a "#", then the string itself.', 'The length tells the decoder how far the string reaches, so its content never needs escaping.', 'item.length + "#" + item; the number turns into digits automatically.', 'A fixed 4-digit length would remove the "#" but cap the string size.', 'Length-prefixed framing, as in many network protocols.'),
      N(8, 'Returns the finished encoded text.', 'This single string is what travels.', 'out holds a header and a body for every string.', 'Returning an array would defeat the purpose.', 'The end of a serialiser.'),
      N(10, 'Starts decode, which rebuilds the list from the text.', 'The receiver calls it on the text it got.', 'It receives one string and returns the list.', 'Splitting on "#" would break as soon as a string contains "#".', 'The reading half of a serialisation format.'),
      N(11, 'Creates the list to rebuild.', 'Decoded strings are added in their original order.', 'An empty array that grows with push.', 'Preallocating is impossible: the count is not stored.', 'Collecting parsed records.'),
      N(12, 'Puts the read position i at the start of the text.', 'A header always begins where the previous string ended.', 'i is an index into the encoded text.', 'Consuming the text with slice each time would copy it repeatedly.', 'A cursor over a byte stream.'),
      N(13, 'Keeps reading while text remains.', 'Every remaining part starts with a header and a string.', 'Stops when i reaches the end of the text.', 'Storing the number of strings first would allow a for loop instead.', 'The main loop of a stream parser.'),
      N(14, 'Starts j at the first digit of the length.', 'j will move to the "#" that ends the header.', 'j starts as a copy of i.', 'indexOf("#", i) finds the same position in one call.', 'Scanning a variable-length header.'),
      N(15, 'Moves on while the character is not "#".', 'The header is digits only, so the first "#" after i always ends it, even if the string contains "#" later.', 'Compares the character at j with "#".', 'indexOf would hide the scan; the loop shows it.', 'Reading up to a delimiter.'),
      N(16, 'Steps j over one digit of the length.', 'Lengths can have several digits (10 or more).', 'j grows by one each pass.', 'Parsing the digits as they pass (len = len * 10 + d) saves the later Number call.', 'Advancing a scan pointer.'),
      N(18, 'Reads the length from the digits between i and j.', 'This is how many characters the next string has.', 'slice takes the digits; Number turns "12" into 12.', 'parseInt(…, 10) is the same.', 'Parsing a numeric header.'),
      N(19, 'Copies exactly len characters after the "#" as the next string.', 'The length says where the string ends, so its content is never inspected: "#" and digits inside it are safe.', 'slice from j + 1 to j + 1 + len; for len 0 it gives an empty string.', 'Scanning for an end marker would need escaping inside the strings.', 'Reading a length-prefixed body.'),
      N(20, 'Moves i past this string, to the next header.', 'The next string\'s header starts right after this body.', 'i jumps to j + 1 + len.', 'Nothing simpler: the position is fully known.', 'Advancing a cursor over a framed stream.'),
      N(22, 'Returns the decoded list.', 'It should equal the list that was encoded.', 'parts holds every rebuilt string.', 'Returning a generator would stream the strings instead.', 'The end of a parser.'),
      N(25, 'Creates a Codec to use.', 'encode and decode are methods, so an instance is needed.', 'new Codec() with no fields.', 'Static methods would avoid the instance.', 'Using a stateless helper object.'),
      N(26, 'Encodes the input list into one string.', 'This is what would be sent over the wire.', 'Calls encode with strs.', 'Encoding to an array of byte values would suit binary channels.', 'The sending side of a round trip.'),
      N(27, 'Decodes the text and returns the list.', 'If the format is right, this equals strs exactly.', 'Calls decode with the encoded text.', 'Comparing with strs inside solve would hide the result.', 'The receiving side of a round trip.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every character is copied once each way for n characters in total; the encoded text adds only a few header characters per string.' },
  },
  teaching: {
    statement: 'Design a Codec with two methods. encode takes a list of strings and returns one string; decode takes that string and must return exactly the original list. The strings may be empty and may contain any ASCII character, including whatever separator you might want to use.',
    inputFormat: 'strs: the list of strings to encode, written as a JSON list such as ["ab", "", "x#1"].',
    outputFormat: 'The list returned by decode(encode(strs)), which must be exactly the input list.',
    intuition: 'Joining with a separator fails as soon as a string contains the separator. Either make the separator impossible (rewrite the data so it never contains it), or do not rely on a separator at all: say up front how long each string is, then copy that many characters without looking at them.',
    bruteForce: 'Write each character as a 3-digit code and end each string with "|": the data is only digits, so "|" is safe. O(n) time, but the message triples in size.',
    optimal: 'Prefix each string with its length and "#". Decode by reading digits up to "#", then copying exactly that many characters. O(n) time, only a few extra characters per string.',
    edgeCases: [
      'A list holding one empty string ([""]) must not decode to an empty list.',
      'Strings containing "#", "|" or digits must survive unchanged.',
      'A string of 10 or more characters gives a length with two digits.',
      'Several empty strings in a row must keep their count.',
    ],
    mistakes: [
      'Joining with a separator such as "," and splitting on it: breaks when a string contains ",".',
      'Using a separator between strings rather than after each one, which makes [] and [""] look the same.',
      'Reading the length as a single digit, which breaks for strings of 10 or more characters.',
      'Splitting the encoded text on "#", which breaks when a string contains "#".',
    ],
    hints: [
      'What goes wrong if one of the strings contains your separator?',
      'If the decoder knew each string\'s length in advance, would it need a separator at all?',
      'How does the decoder know where the length itself ends?',
    ],
    interview: 'Point out at once why a plain separator fails, then offer escaping or length-prefixing. Length-prefixing is the usual answer: O(n) in both directions, no escaping, and it is how many real network protocols frame messages. Mention [""] versus [] as the edge case you tested.',
  },
  examples: [
    { name: 'An empty string between two words', raw: { strs: '["sun", "", "moon"]' }, why: 'The empty string in the middle must come back as an empty string, in its place.' },
    { name: 'Strings that look like the format', raw: { strs: '["12#x", "#", "a|b"]' }, why: 'The strings contain "#", digits and "|", the very symbols the two formats use; both still decode correctly.' },
    { name: 'One empty string', raw: { strs: '[""]' }, why: 'The smallest list; it must not come back as an empty list.' },
    { name: 'A ten-character string', raw: { strs: '["hi, there!", "z"]' }, why: 'The first string has 10 characters, so its length header has two digits.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, MAX_ITEMS);
    const alphabet = 'ab#|1 ,9';
    const items: string[] = [];
    let total = 0;
    for (let k = 0; k < count; k++) {
      const len = Math.min(randInt(rand, 0, rand() < 0.2 ? MAX_LEN : 4), MAX_TOTAL - total);
      let word = '';
      for (let c = 0; c < len; c++) word += alphabet.charAt(randInt(rand, 0, alphabet.length - 1));
      total += word.length;
      items.push(word);
    }
    return { strs: JSON.stringify(items) };
  },
});
