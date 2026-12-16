import type { SourceFile } from '../../../ide/runners/types.js';

/**
 * Typed input for a Java program. The in-browser Java has no standard input, so a program that
 * reads `System.in` is given one: its `System.in` becomes a stream over the text in the Input box,
 * and `Scanner` is supplied by Odyssey. Every change stays on the line it was made on, so a
 * compiler message still names the right line. A program that reads nothing is left alone.
 */

/** Comments, strings and characters blanked out, everything else in its place. */
export function bare(source: string): string {
  return source.replace(/"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

export function withInput(source: string): SourceFile[] {
  return withInputs([{ name: fileName(bare(source)), content: source }]);
}

/**
 * The same for a program of several files, which may be in packages: a file with a `package` line
 * is put in that package's folder, whatever tab it was written in.
 */
export function withInputs(files: ReadonlyArray<SourceFile>): SourceFile[] {
  const read = files.map((f) => ({ ...f, code: bare(f.content) }));
  const placed = (f: { name: string; code: string }) => {
    const folder = /^\s*package\s+([\w.]+)\s*;/m.exec(f.code)?.[1];
    const base = f.name.split('/').pop() ?? f.name;
    return folder === undefined ? base : `${folder.replace(/\./g, '/')}/${base}`;
  };
  const reads = read.some((f) => /\bSystem\s*\.\s*in\b|\bScanner\b/.test(f.code));
  if (!reads) return read.map((f) => ({ name: placed(f), content: f.content }));
  const own = read.some((f) => /\bclass\s+Scanner\b/.test(f.code));
  const out = read.map((f) => {
    const edits: Array<{ at: number; end: number; text: string }> = [];
    const put = (pattern: RegExp, text: string) => {
      for (const m of f.code.matchAll(pattern)) edits.push({ at: m.index, end: m.index + m[0].length, text });
    };
    put(/\bSystem\s*\.\s*in\b/g, 'odyssey.io.OdyIn.in');
    if (!own) {
      put(/\bimport\s+java\s*\.\s*util\s*\.\s*Scanner\s*;/g, 'import odyssey.io.Scanner;');
      put(/\bimport\s+java\s*\.\s*util\s*\.\s*InputMismatchException\s*;/g, 'import odyssey.io.InputMismatchException;');
      // One name at a time beats a whole package, so these win over java.util.*.
      put(/\bimport\s+java\s*\.\s*util\s*\.\s*\*\s*;/g, 'import java.util.*; import odyssey.io.Scanner; import odyssey.io.InputMismatchException;');
      put(/\bjava\s*\.\s*util\s*\.\s*Scanner\b(?!\s*;)/g, 'odyssey.io.Scanner');
    }
    for (const m of f.code.matchAll(/\bstatic\s+void\s+main\s*\(\s*(?:final\s+)?String\s*(?:\[\s*\]|\.\.\.)?\s*(\w+)\s*(?:\[\s*\])?\s*\)[^{;]*\{/g)) edits.push({ at: m.index + m[0].length, end: m.index + m[0].length, text: ` odyssey.io.OdyIn.set(${m[1]!});` });
    let content = '';
    let pos = 0;
    for (const e of edits.sort((a, b) => a.at - b.at)) {
      content += f.content.slice(pos, e.at) + e.text;
      pos = e.end;
    }
    return { name: placed(f), content: content + f.content.slice(pos) };
  });
  return [...out, { name: 'odyssey/io/OdyIn.java', content: ODY_IN }, ...(own ? [] : [{ name: 'odyssey/io/Scanner.java', content: SCANNER }, { name: 'odyssey/io/InputMismatchException.java', content: MISMATCH }])];
}

/** A public class must be in a file of its own name; anything else is Main.java. */
export function fileName(code: string): string {
  const open = /\bpublic\s+(?:(?:final|abstract|sealed|strictfp)\s+)*(?:class|interface|enum|record)\s+(\w+)/.exec(code);
  return `${open?.[1] ?? 'Main'}.java`;
}

/**
 * \u0001 at the start of the input means the program is being typed into (ide/runners/typed.ts):
 * when it asks for a line that is not there yet, the run ends and says it is waiting. It ends by an
 * Error, which a program's own \`catch (Exception e)\` lets through.
 */
const ODY_IN = `package odyssey.io;
public final class OdyIn {
  public static java.io.InputStream in = new Typed("", true);
  public static void set(String[] args) {
    if (args.length == 0) return;
    String s = args[0];
    boolean typed = s.startsWith("\\u0001");
    boolean over = !typed || s.endsWith("\\u0004");
    in = new Typed(typed ? s.substring(1, s.length() - (over ? 1 : 0)) : s, over);
  }
  private static final class Waiting extends Error { }
  private static final class Typed extends java.io.InputStream {
    private final byte[] all;
    private final boolean over;
    private int at = 0;
    Typed(String s, boolean over) { all = s.getBytes(java.nio.charset.StandardCharsets.UTF_8); this.over = over; }
    private boolean dry() {
      if (at < all.length) return false;
      if (over) return true;
      System.out.print("\\u0001WAITING\\u0001");
      System.out.flush();
      System.err.print("\\u0001WAITING\\u0001");
      System.err.flush();
      throw new Waiting();
    }
    @Override public int read() { return dry() ? -1 : all[at++] & 255; }
    /** One line at most, as a terminal hands it over. */
    @Override public int read(byte[] b, int from, int n) {
      if (n == 0) return 0;
      if (dry()) return -1;
      int k = 0;
      while (k < n && at < all.length) { byte c = all[at++]; b[from + k++] = c; if (c == 10) break; }
      return k;
    }
    @Override public int available() { return 0; }
  }
}
`;

/** This Java's library lacks it. */
const MISMATCH = `package odyssey.io;
public class InputMismatchException extends java.util.NoSuchElementException {
  public InputMismatchException(String s) { super(s); }
}
`;

/** The parts of java.util.Scanner a learner's program uses: words, lines and numbers. It reads a line only when it needs one. */
const SCANNER = `package odyssey.io;
import java.util.NoSuchElementException;
public final class Scanner implements AutoCloseable {
  private final java.io.InputStream in;
  private String text = "";
  private int at = 0;
  public Scanner(java.io.InputStream in) { this.in = in; }
  public Scanner(String s) { in = null; text = s; }
  /** Adds one more line to the text; false at the end of the input. */
  private boolean more() {
    if (in == null) return false;
    java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
    try { for (int c = in.read(); c >= 0; c = in.read()) { b.write(c); if (c == 10) break; } } catch (java.io.IOException e) { }
    if (b.size() == 0) return false;
    text = text.substring(at) + new String(b.toByteArray(), java.nio.charset.StandardCharsets.UTF_8).replace("\\r\\n", "\\n");
    at = 0;
    return true;
  }
  private int skip() { int i = at; while (i < text.length() && Character.isWhitespace(text.charAt(i))) i++; return i; }
  private String peek() {
    while (skip() == text.length()) if (!more()) return null;
    int i = skip(), j = i;
    while (j < text.length() && !Character.isWhitespace(text.charAt(j))) j++;
    return text.substring(i, j);
  }
  public boolean hasNext() { return peek() != null; }
  public String next() {
    String w = peek();
    if (w == null) throw new NoSuchElementException("The program asked for more input than the Input box holds.");
    at = skip() + w.length();
    return w;
  }
  public boolean hasNextLine() { return at < text.length() || more(); }
  public String nextLine() {
    if (!hasNextLine()) throw new NoSuchElementException("The program asked for another line, and the Input box has no more.");
    int e = text.indexOf('\\n', at);
    String l = e < 0 ? text.substring(at) : text.substring(at, e);
    at = e < 0 ? text.length() : e + 1;
    return l;
  }
  private InputMismatchException not(String kind, String w) { return new InputMismatchException("The input \\"" + w + "\\" is not " + kind + "."); }
  public int nextInt() { String w = need(); try { int n = Integer.parseInt(w); next(); return n; } catch (NumberFormatException e) { throw not("a whole number", w); } }
  public long nextLong() { String w = need(); try { long n = Long.parseLong(w); next(); return n; } catch (NumberFormatException e) { throw not("a whole number", w); } }
  public double nextDouble() { String w = need(); try { double n = Double.parseDouble(w); next(); return n; } catch (NumberFormatException e) { throw not("a number", w); } }
  public float nextFloat() { return (float) nextDouble(); }
  public boolean nextBoolean() { String w = need(); if (!w.equalsIgnoreCase("true") && !w.equalsIgnoreCase("false")) throw not("true or false", w); next(); return w.equalsIgnoreCase("true"); }
  private String need() { String w = peek(); if (w == null) return next(); return w; }
  public boolean hasNextInt() { String w = peek(); if (w == null) return false; try { Integer.parseInt(w); return true; } catch (NumberFormatException e) { return false; } }
  public boolean hasNextLong() { String w = peek(); if (w == null) return false; try { Long.parseLong(w); return true; } catch (NumberFormatException e) { return false; } }
  public boolean hasNextDouble() { String w = peek(); if (w == null) return false; try { Double.parseDouble(w); return true; } catch (NumberFormatException e) { return false; } }
  public Scanner useDelimiter(String s) { throw new UnsupportedOperationException("useDelimiter does not work here: read a line and split it."); }
  public void close() { }
}
`;
