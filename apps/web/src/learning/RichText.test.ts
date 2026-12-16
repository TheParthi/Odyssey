import { describe, expect, it } from 'vitest';
import { renderInline } from './RichText.js';

/** The tokeniser, tested without a DOM: it is the whole of the component's behaviour. */
describe('inline emphasis in lesson prose', () => {
  const kinds = (text: string) =>
    renderInline(text).map((n) =>
      typeof n === 'object' && n !== null && 'type' in n ? String((n as { type: unknown }).type) : '?',
    );

  it('turns **text** into a strong element', () => {
    expect(kinds('a **b** c')).toContain('strong');
  });

  it('turns `text` into a code element', () => {
    expect(kinds('run `select 1` now')).toContain('code');
  });

  it('leaves plain prose as a single fragment', () => {
    expect(renderInline('nothing special here')).toHaveLength(1);
  });

  it('leaves an unmatched marker literal, so an author sees their own mistake', () => {
    const out = renderInline('an **unclosed emphasis');
    expect(out).toHaveLength(1);
  });

  it('does not treat an empty pair as emphasis', () => {
    expect(kinds('a ** ** b')).not.toContain('strong');
  });

  /*
   * `*single*` emphasis. The owner found "*amortised*" printed literally on the DSA lesson
   * (2026-12-11); all five curricula author emphasis this way. The cases that must NOT become
   * emphasis are taken verbatim from the SQL and Programming curricula, where a bare `*` is
   * multiplication or a column wildcard, not markup.
   */
  it('turns *text* into an em element', () => {
    expect(kinds('that is what *amortised* means')).toContain('em');
  });

  it('emphasises a multi-word run', () => {
    expect(kinds('`elif` runs *at most one* branch')).toContain('em');
  });

  it('leaves count(*) alone, even twice in one line', () => {
    expect(kinds('select count(*) from employees group by d having count(*) > 100')).not.toContain('em');
  });

  it('leaves SELECT * alone', () => {
    expect(kinds('SELECT * asks for every column')).not.toContain('em');
  });

  it('leaves multiplication alone', () => {
    expect(kinds('work out 3 * 4 first, then print(price * quantity)')).not.toContain('em');
  });

  it('does not let emphasis cross a line break', () => {
    expect(kinds('price = 3\nquantity = 7\nprint(price * quantity)')).not.toContain('em');
  });

  it('still reads **bold** as bold, not as two emphasised runs', () => {
    const k = kinds('a **b** c');
    expect(k).toContain('strong');
    expect(k).not.toContain('em');
  });

  /*
   * Emphasis inside bold. LLD lesson 1's caution was printed with every marker showing, because
   * bold could not contain an asterisk. The sentence is the lesson's own.
   */
  it('reads emphasis inside bold as one bold run holding an em', () => {
    const out = renderInline('but **"can I describe what this class is for without using *and*"**.');
    expect(kinds('but **"can I describe what this class is for without using *and*"**.')).toEqual(['Symbol(react.fragment)', 'strong', 'Symbol(react.fragment)']);
    const strong = out[1] as { props: { children: ReadonlyArray<{ type: unknown }> } };
    expect(strong.props.children.map((c) => String(c.type))).toContain('em');
  });

  it('reads code inside emphasis as an em holding a code element', () => {
    const out = renderInline('means *from now on, `price` means 3*.');
    const em = out[1] as { type: unknown; props: { children: ReadonlyArray<{ type: unknown }> } };
    expect(String(em.type)).toBe('em');
    expect(em.props.children.map((c) => String(c.type))).toContain('code');
  });

  it('keeps two bold runs on one line as two', () => {
    expect(kinds('**one** and **two**').filter((k) => k === 'strong')).toHaveLength(2);
  });

  it('does not make bold out of multiplication between two bold-looking marks', () => {
    expect(kinds('a ** 3 * 4 ** b')).not.toContain('strong');
  });

  it('leaves an unmatched single marker literal', () => {
    expect(renderInline('an *unclosed emphasis')).toHaveLength(1);
  });
});
