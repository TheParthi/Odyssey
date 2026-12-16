import { Fragment, type ReactNode } from 'react';

/**
 * Inline emphasis in lesson prose, rendered rather than printed.
 *
 * Both curricula were authored with `**bold**` and `` `code` `` in their prose blocks, and both
 * lesson panels rendered the string verbatim, so every lesson in the product has been showing
 * literal asterisks and backticks to learners. Found by looking at a rendered page on
 * 2026-12-06; no test caught it, because every test asserted on the source string, which was
 * being displayed faithfully — just not as anybody intended.
 *
 * Deliberately **not** a markdown library and deliberately **not** `dangerouslySetInnerHTML`.
 * Lesson prose is authored in this repository, but "it is our own content" is exactly the
 * reasoning that puts an injection path into a product; this builds React elements from a
 * tokenised string and cannot emit markup at all. Two inline forms are supported because two
 * are what the content uses — anything else stays literal, visibly, so an author finds out.
 */
export function RichText({ children }: { children: string }) {
  return <>{renderInline(children)}</>;
}

/*
 * Three inline forms, in this order: `**bold**`, then `*emphasis*`, then `` `code` ``.
 *
 * `*single asterisk*` was added on 2026-12-11: the owner saw "*amortised*" printed literally in
 * the DSA lesson, and the same authored form turns out to be used in all five curricula
 * (`*before*`, `*conflict*`, `*at most one*`, `*implement*`, and dozens more), so every studio
 * was showing it raw.
 *
 * It is deliberately the strictest of the three, because a bare `*` is NOT always emphasis in
 * this content: the SQL lessons say `SELECT *` and `count(*)`, and the Programming lessons say
 * `price * quantity` and `3 * 4` in prose. So the opening `*` must be followed immediately by a
 * character that is neither whitespace nor `)`, the closing `*` must be preceded immediately by
 * a non-space, and the run may not cross a newline. Every multiplication and every `count(*)`
 * in the curricula fails one of those, and stays literal. `**bold**` is listed first so a bold
 * run is never mistaken for two emphasised ones.
 *
 * A bold run may hold emphasised words: LLD lesson 1 says `**"can I describe ... without using
 * *and*"**`, and while bold was "no asterisk inside" the whole sentence was printed with its
 * markers (seen on the rendered page, 2026-12-14). So bold is plain text and complete `*emphasis*`
 * runs, and what is inside is rendered by the same rules.
 */
const EM = String.raw`\*(?![\s)*])[^*\n]*[^*\s]\*`;
const TOKEN = new RegExp('(\\*\\*(?:[^*]|' + EM + ')+\\*\\*|' + EM + '|`[^`]+`)', 'g');

export function renderInline(text: string): ReactNode[] {
  return text.split(TOKEN).map((piece, i) => {
    // Whitespace-only emphasis is a typo, not a decision. It stays literal so the author sees
    // it, rather than silently becoming an invisible bold space.
    if (piece.startsWith('**') && piece.endsWith('**') && piece.slice(2, -2).trim().length > 0) {
      const inner = piece.slice(2, -2);
      return <strong key={i}>{inner.includes('*') ? renderInline(inner) : inner}</strong>;
    }
    if (piece.startsWith('*') && piece.endsWith('*') && !piece.startsWith('**') && piece.slice(1, -1).trim().length > 0) {
      // Emphasis may hold code: Programming lesson 1 says *from now on, `price` means 3*.
      const inner = piece.slice(1, -1);
      return <em key={i}>{inner.includes('`') ? renderInline(inner) : inner}</em>;
    }
    if (piece.startsWith('`') && piece.endsWith('`') && piece.slice(1, -1).trim().length > 0) {
      return (
        <code className="u-mono" key={i}>
          {piece.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={i}>{piece}</Fragment>;
  });
}
