import type { LineNote, Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly text: string;
  readonly w: number;
  readonly h: number;
  readonly fonts: number[];
}

const MAX_TEXT = 8;
const MAX_FONTS = 8;
const MAX_FONT = 40;
const MAX_W = 400;
const MAX_H = 50;

/** The simulated font model, written separately from the listing's FontInfo for the oracle. */
const charWidth = (size: number, ch: string): number => Math.ceil((size * (1 + ((ch.charCodeAt(0) - 97) % 3))) / 2);
const lineHeight = (size: number): number => size + 2;

const header = solveNote(
  'returns the largest font size from the sorted list fonts at which text fits on one line of a w × h screen, or -1',
  'text, w, h and fonts',
  'A plain function drives the search; the FontInfo class stands in for the measuring API the platform would give you.',
  'Auto-sizing text to a box: banners, labels, captions that must fill but not overflow a fixed area.',
);

/** Notes for the FontInfo class, the same in both listings; `c` is the line of `class FontInfo {`. */
function fontNotes(c: number): LineNote[] {
  return [
    N(c, 'Declares FontInfo, the stand-in for the hidden measuring API.', 'In the real problem the platform measures characters; here this class plays that part with a simple made-up model.', 'The class is defined when the listing loads, before solve is called.', 'Plain functions would measure just as well, but the original hands you an object.', 'Simulating an API whose internals the caller must not rely on.'),
    N(c + 1, 'Declares getWidth, the width of one character at a font size.', 'The line width is the sum of its characters\' widths.', 'It takes a font size and one lowercase letter.', 'Measuring the whole string at once would hide the per-letter cost.', 'A per-item cost function.'),
    N(c + 2, 'Computes the letter\'s width in this model.', 'Letters get weight 1, 2 or 3 (a, b, c, then repeating), and wider fonts make every letter wider.', 'size × weight / 2, rounded up.', 'Any rule works as long as width never shrinks when the size grows.', 'A monotone measuring rule, which is what makes binary search valid.'),
    N(c + 4, 'Declares getHeight, the line height at a font size.', 'The line must also fit the screen height.', 'It takes a font size only; height does not depend on the letters.', 'Measuring the tallest letter would be a different model.', 'A second, independent limit.'),
    N(c + 5, 'Computes the line height in this model.', 'A bigger font needs a taller line.', 'The size plus 2 units of spacing.', 'Any rule works as long as height never shrinks when the size grows.', 'A monotone measuring rule.'),
  ];
}

const FONT = `class FontInfo {
  getWidth(fontSize, ch) {
    return Math.ceil(fontSize * (1 + (ch.charCodeAt(0) - 97) % 3) / 2);
  }
  getHeight(fontSize) {
    return fontSize + 2;
  }
}`;

function picture(v: Vars, input: In): Viz {
  const n = input.fonts.length;
  const marks: Record<string, number> = {};
  for (const name of ['i', 'lo', 'hi', 'mid']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < n) marks[name] = x;
  }
  const lo = typeof v['lo'] === 'number' ? v['lo'] : null;
  const hi = typeof v['hi'] === 'number' ? v['hi'] : null;
  const range: [number, number] | null = lo !== null && hi !== null && lo <= hi && hi < n ? [lo, hi] : null;
  return arrayViz(input.fonts, { marks, highlight: Object.values(marks), range });
}

export const maximumFontToFitASentenceInAScreen = problem<In, number>({
  id: 'maximum-font-to-fit-a-sentence-in-a-screen',
  title: 'Maximum Font To Fit A Sentence In A Screen',
  source: restCredit(672, 'Maximum Font To Fit A Sentence In A Screen', [
    page('TakeUForward practice page: "Maximum Font To Fit A Sentence In A Screen"', 'https://takeuforward.org/practice/dsa/maximum-font-to-fit-a-sentence-in-a-screen'),
    doocs(1618, 'Maximum Font to Fit a Sentence in a Screen'),
    leetcode('maximum-font-to-fit-a-sentence-in-a-screen', 1618, 'Maximum Font to Fit a Sentence in a Screen'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0672'],
  fields: [
    { name: 'text', label: 'Text', hint: '1 to 8 lowercase letters.' },
    { name: 'w', label: 'Screen width w', hint: 'A whole number from 1 to 400.' },
    { name: 'h', label: 'Screen height h', hint: 'A whole number from 1 to 50.' },
    { name: 'fonts', label: 'Font sizes', hint: '1 to 8 whole numbers from 1 to 40, strictly increasing, separated by commas.' },
  ],
  limits: 'Text of 1–8 lowercase letters; w 1–400; h 1–50; 1–8 strictly increasing font sizes from 1 to 40. Measuring model: a letter is weight 1, 2 or 3 (a = 1, b = 2, c = 3, d = 1, …), its width is ceil(size × weight / 2), and the line height is size + 2. (The original allows 50,000 letters and 100,000 fonts and hides its measurements behind FontInfo.)',
  parse(raw): Parsed<In> {
    const text = word(raw['text'], 'text', { min: 1, max: MAX_TEXT, alphabet: /^[a-z]+$/, describe: 'lowercase letters' });
    if (!text.ok) return text;
    const w = intValue(raw['w'], 'w', 1, MAX_W);
    if (!w.ok) return w;
    const h = intValue(raw['h'], 'h', 1, MAX_H);
    if (!h.ok) return h;
    const fonts = intList(raw['fonts'], 'fonts', { min: 1, max: MAX_FONTS, lo: 1, hi: MAX_FONT });
    if (!fonts.ok) return fonts;
    for (let k = 1; k < fonts.input.length; k++) {
      const prev = fonts.input[k - 1] ?? 0;
      const cur = fonts.input[k] ?? 0;
      if (cur <= prev) return err('fonts', `Font sizes must be strictly increasing, but ${S(cur)} comes after ${S(prev)}.`);
    }
    return { ok: true, input: { text: text.input, w: w.input, h: h.input, fonts: fonts.input } };
  },
  oracle({ text, w, h, fonts }) {
    const ok = fonts.filter((f) => lineHeight(f) <= h && [...text].reduce((a, ch) => a + charWidth(f, ch), 0) <= w);
    return ok.length === 0 ? -1 : Math.max(...ok);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every font from the largest down',
    idea: 'Measure the text at each font size, starting with the largest, and return the first size whose line height fits h and whose total width fits w. Correct, but in the worst case every font is measured against the whole text.',
    watch: ['i', 'f', 'height', 'width', 'k'],
    listing: `function solve({ text, w, h, fonts }) {
  const info = new FontInfo();
  let i = 0, f = 0, height = 0, width = 0, k = 0;
  for (i = fonts.length - 1; i >= 0; i--) {
    f = fonts[i];
    height = info.getHeight(f);
    width = 0;
    for (k = 0; k < text.length; k++) {
      width += info.getWidth(f, text[k]);
    }
    if (height <= h && width <= w) {
      return f;
    }
  }
  return -1;
}
${FONT}`,
    notes: [
      header,
      N(2, 'Creates the measuring object, info.', 'Widths and heights may only be obtained through it.', 'new FontInfo() needs no arguments in this model.', 'Hard-coding the measuring rule in solve would break the "hidden API" rule.', 'Setting up a simulated API before using it.'),
      N(3, 'Declares the loop variables and measurements once.', 'Keeping them alive the whole time lets every step show them.', 'One let statement; the loops only reassign them.', 'Declaring them inside the loops works too but hides them between passes.', 'Preparing reusable loop state.'),
      N(4, 'Walks the fonts from the largest to the smallest, i.', 'The first size that fits, going down, is the largest that fits.', 'i runs from the last index down to 0.', 'Going upward would have to continue to the end to be sure.', 'Searching from the best end so the first hit is the answer.'),
      N(5, 'Takes the font size at index i, f.', 'This is the size being measured.', 'A plain read from the sorted list.', 'Using fonts[i] everywhere reads less clearly.', 'Naming the current candidate.'),
      N(6, 'Measures the line height at size f.', 'The line must fit the screen height h.', 'info.getHeight(f).', 'Skipping the width when the height already fails would save calls; this version keeps it plain.', 'Querying a measuring API.'),
      N(7, 'Starts the line width at 0.', 'The width is the sum over all letters.', 'width goes back to 0 for each font.', 'Carrying the width over from another font would be wrong.', 'Resetting an accumulator.'),
      N(8, 'Walks the letters of the text, k.', 'Every letter adds its own width.', 'k runs from 0 to the last letter.', 'Stopping once the width passes w is the early exit the optimal version uses.', 'Summing a cost over a sequence.'),
      N(9, 'Adds the width of letter k at size f.', 'The line width is the total of the letter widths.', 'info.getWidth(f, text[k]) for this letter.', 'Grouping equal letters and multiplying would save calls on long texts.', 'Accumulating per-item costs.'),
      N(11, 'Checks whether the text fits both height and width.', 'Both limits must hold for the font to be usable.', 'Two comparisons joined with &&.', 'Checking only width forgets the height limit.', 'Testing a candidate against two limits.'),
      N(12, 'Returns f, the largest font that fits.', 'Every larger font was already tried and failed.', 'The loop goes downward, so the first fit is the largest.', 'Recording f and continuing would only find smaller sizes.', 'Stopping a search at the first hit from the best end.'),
      N(15, 'Returns -1: no font fits.', 'Even the smallest font is too big for the screen.', 'The problem asks for -1 in that case.', 'Returning 0 could be mistaken for a font size.', 'Reporting an unsuccessful search.'),
      ...fontNotes(17),
    ],
    complexity: { time: 'O(F · L)', space: 'O(1)', reason: 'Each of the F fonts may be measured against all L letters; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Binary search the font list',
    idea: 'A bigger font is never narrower or shorter, so "fits" is true for every size up to some point and false after it. Binary search the sorted font list for the last size that fits, measuring at most about log2(F) fonts and stopping each measurement as soon as the width passes w.',
    watch: ['lo', 'hi', 'mid', 'ok', 'best', 'f', 'height', 'width', 'k'],
    listing: `function solve({ text, w, h, fonts }) {
  const info = new FontInfo();
  let lo = 0;
  let hi = fonts.length - 1;
  let best = -1;
  let mid = 0, ok = false;
  while (lo <= hi) {
    mid = Math.floor((lo + hi) / 2);
    ok = fits(fonts[mid]);
    if (ok) {
      best = fonts[mid];
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
  function fits(f) {
    const height = info.getHeight(f);
    if (height > h) {
      return false;
    }
    let width = 0;
    for (let k = 0; k < text.length; k++) {
      width += info.getWidth(f, text[k]);
      if (width > w) {
        return false;
      }
    }
    return true;
  }
}
${FONT}`,
    notes: [
      header,
      N(2, 'Creates the measuring object, info.', 'Widths and heights may only be obtained through it.', 'new FontInfo() needs no arguments in this model.', 'Hard-coding the measuring rule in solve would break the "hidden API" rule.', 'Setting up a simulated API before using it.'),
      N(3, 'Starts the search window at the first font, lo = 0.', 'Any font in the list could be the answer.', 'lo is the first index still possible.', 'A half-open window needs different update rules.', 'Opening a binary search.'),
      N(4, 'Ends the search window at the last font, hi.', 'The largest font is the best case.', 'hi is the last index still possible (inclusive).', 'Starting hi past the end would need a guard on every read.', 'Opening a binary search.'),
      N(5, 'Starts best at -1, the answer when nothing fits.', 'If no font passes, -1 is returned unchanged.', 'Every real font size is at least 1.', 'Returning fonts[hi] at the end would need a check that hi is still valid.', 'A sentinel meaning "nothing found yet".'),
      N(6, 'Declares the probe and its result once.', 'Keeping them alive the whole time lets every step show them.', 'One let statement; the loop reassigns them.', 'Declaring them inside the loop hides them between rounds.', 'Preparing reusable loop state.'),
      N(7, 'Keeps searching while the window is not empty.', 'Each round settles whether the middle font fits.', 'lo and hi are inclusive; the loop ends when they cross.', 'Trying every font is the brute force.', 'A binary search for the last true value.'),
      N(8, 'Picks the middle font index, mid.', 'Measuring the middle rules out half of the window.', 'The floor of the average of lo and hi.', 'Any index in the window works, but the middle halves it.', 'Choosing the probe of a binary search.'),
      N(9, 'Measures whether the text fits at that font size, ok.', 'The search decision depends on this one answer.', 'fits checks the height first, then sums letter widths.', 'Inlining the measuring loop here would make solve harder to read.', 'Calling a monotone yes/no test.'),
      N(10, 'Checks whether the middle font fits.', 'If it fits, a bigger one might too; if not, only smaller ones can.', 'ok is true or false.', 'Comparing measurements here would repeat the logic of fits.', 'The decision of a binary search.'),
      N(11, 'Records this font as the best so far.', 'It fits, and it is larger than every earlier fitting probe.', 'best takes fonts[mid].', 'Remembering mid and reading fonts at the end also works.', 'Keeping the last success of a search.'),
      N(12, 'Looks only at bigger fonts: lo = mid + 1.', 'mid fits; the question is whether a larger one also fits.', 'lo moves just past mid.', 'lo = mid could loop forever.', 'Discarding the left half after a success.'),
      N(14, 'Looks only at smaller fonts: hi = mid - 1.', 'mid does not fit, so no larger font fits either.', 'hi moves just below mid.', 'hi = mid could loop forever.', 'Discarding the right half after a failure.'),
      N(17, 'Returns the largest fitting font, or -1.', 'The window is empty, so every font has been ruled in or out.', 'best holds the last font that passed.', 'Returning fonts[lo] would be past the answer.', 'The end of a binary search for the last true value.'),
      N(18, 'Declares fits, which says whether the text fits at size f.', 'Keeping the measuring apart lets the search read like a plain binary search.', 'It takes everything it needs as arguments and returns true or false.', 'A method on FontInfo would mix our logic into the platform\'s API.', 'Separating a test from the search that uses it.'),
      N(19, 'Measures the line height at size f.', 'The height can rule the font out before any width is measured.', 'info.getHeight(f).', 'Measuring width first would waste calls when the height already fails.', 'Checking the cheapest limit first.'),
      N(20, 'Checks whether the line is taller than the screen.', 'A line taller than h cannot fit whatever its width.', 'One comparison with h.', 'height >= h would refuse a line that fits exactly.', 'An early-out test.'),
      N(21, 'Returns false: too tall.', 'No need to measure any letters.', 'The search will move to smaller fonts.', 'Carrying on to measure width would waste calls.', 'Leaving a check as soon as it fails.'),
      N(23, 'Starts the line width at 0.', 'The width is the sum of the letter widths.', 'width grows letter by letter.', 'Measuring the whole text in one call is not offered by the API.', 'Starting an accumulator.'),
      N(24, 'Walks the letters of the text, k.', 'Every letter adds its own width.', 'k runs from 0 to the last letter.', 'Grouping equal letters and multiplying would save calls on long texts.', 'Summing a cost over a sequence.'),
      N(25, 'Adds the width of letter k at size f.', 'The line width is the total of the letter widths.', 'info.getWidth(f, text[k]) for this letter.', 'Recomputing the whole sum each time would repeat work.', 'Accumulating per-item costs.'),
      N(26, 'Checks whether the line is already wider than the screen.', 'Widths only add up, so once over w it stays over.', 'One comparison with w after each letter.', 'Checking only at the end measures letters for nothing.', 'An early exit on a growing sum.'),
      N(27, 'Returns false: too wide.', 'The rest of the letters cannot make the line narrower.', 'The search will move to smaller fonts.', 'Finishing the loop would waste measuring calls.', 'Leaving a check as soon as it fails.'),
      N(30, 'Returns true: the text fits at size f.', 'Both the height and the full width are within the screen.', 'Reached only when no check failed.', 'Returning the width would let the caller decide, but true or false is all the search needs.', 'The success path of a yes/no test.'),
      ...fontNotes(33),
    ],
    complexity: { time: 'O(L log F)', space: 'O(1)', reason: 'About log2(F) fonts are measured, each against at most L letters; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'You want to show a word on a single line of a screen that is w units wide and h units tall. You may use any size from a sorted list of font sizes, and a measuring object tells you the width of a letter at a size and the height of a line at a size; bigger sizes never measure smaller. Return the largest size at which the whole word fits within the screen, or -1 if even the smallest is too big.',
    inputFormat: 'text: lowercase letters. w and h: the screen width and height. fonts: strictly increasing font sizes. The measuring rules are given in the limits.',
    outputFormat: 'One number: the largest font size in the list that fits, or -1 when none fits.',
    intuition: 'Because sizes only grow, "this font fits" is true for small fonts and false from some point on. That true-then-false shape is exactly what binary search needs: measure the middle font, keep the half where the boundary is.',
    bruteForce: 'Measure the text at every font from the largest down and return the first that fits: O(F · L) measuring calls.',
    optimal: 'Binary search the font list with a fits(f) test that checks height first and stops summing widths once over w: O(L log F) calls, O(1) memory.',
    edgeCases: ['A single font, which either fits or gives -1.', 'A single letter.', 'Height rules out large fonts even when the width would fit.', 'No font fits at all → -1.'],
    mistakes: ['Checking only the width and forgetting the height limit.', 'Using lo = mid or hi = mid with an inclusive window, which can loop forever.', 'Returning fonts[lo] or fonts[hi] without checking that it fits.'],
    hints: ['If a font of size 12 does not fit, can a font of size 14 fit?', 'What single yes/no question would you ask about one font size?'],
    interview: 'State the monotonicity assumption (width and height never shrink as the size grows) before using binary search, and mention that it is what the API guarantees. Measuring height first and stopping the width sum early are cheap wins worth saying out loud.',
  },
  examples: [
    { name: 'Width decides', raw: { text: 'cab', w: '20', h: '30', fonts: '4, 6, 8, 10, 12' }, why: 'At size 8 the word is 24 wide, over 20; size 6 gives 18, so the answer is 6.' },
    { name: 'Height decides', raw: { text: 'a', w: '100', h: '10', fonts: '5, 8, 9, 20' }, why: 'The width is never a problem, but size 9 needs a line 11 tall: the answer is 8.' },
    { name: 'Nothing fits', raw: { text: 'zz', w: '3', h: '50', fonts: '7' }, why: 'Each z is 7 wide at size 7, far over 3: -1.' },
    { name: 'One font, one letter', raw: { text: 'd', w: '1', h: '3', fonts: '1' }, why: 'The smallest case: width 1 and height 3 fit exactly, so the answer is 1.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_TEXT);
    let text = '';
    for (let k = 0; k < len; k++) text += String.fromCharCode(97 + randInt(rand, 0, 25));
    const count = randInt(rand, 1, MAX_FONTS);
    const set = new Set<number>();
    while (set.size < count) set.add(randInt(rand, 1, MAX_FONT));
    const fonts = [...set].sort((a, b) => a - b);
    return { text, w: S(randInt(rand, 1, MAX_W)), h: S(randInt(rand, 1, MAX_H)), fonts: fonts.join(', ') };
  },
});
