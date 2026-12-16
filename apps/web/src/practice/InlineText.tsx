import { Fragment } from 'react';

/**
 * Lesson text written with inline code in backticks, rendered as inline code.
 *
 * The curriculum writes `select name, salary from employees` the way anyone writing about code
 * does. Printed as plain text, the learner met the backticks themselves — raw markup in the
 * middle of a question (UI standard §3: monospace for code, interface font for prose).
 *
 * Deliberately not a markdown renderer: only paired backticks, nothing else. Text with an odd
 * number of backticks is left exactly as written rather than guessed at, so no sentence can be
 * silently swallowed by an unclosed span.
 */
export function InlineText({ text }: { text: string }) {
  const parts = text.split('`');
  if (parts.length < 3 || parts.length % 2 === 0) return <>{text}</>;
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          // eslint-disable-next-line react/no-array-index-key -- the split index IS the identity
          <code className="u-mono" key={i}>
            {part}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
