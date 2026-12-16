import { tokenizeSource } from '@odyssey/engine-dsa/algo';
import type { SourceFile } from '../ide/runners/types.js';

/**
 * A learner's Java classes, rewritten so they report who calls whom. This Java has no reflection,
 * so each class is given what a watcher needs: its name, its fields, and around every method a
 * wrapper that says the call and the answer. A method's own text stays on its own lines (the
 * wrapper goes on the line the method starts on), so a compiler message still names the right line.
 *
 * Left alone: enums, interfaces, exceptions, static methods, equals/hashCode/toString/compareTo,
 * and plain getters (`return field;`), which are how Java reads a field.
 */

type Tok = ReturnType<typeof tokenizeSource>[number];
interface Cls {
  readonly name: string;
  readonly kind: 'class' | 'record' | 'enum' | 'interface';
  readonly parent: string | null;
  /** Token index of the body's `{` and `}`. */
  readonly open: number;
  readonly close: number;
  readonly line: number;
  /** Where `implements` goes, and whether the class has it already. */
  readonly implementsAt: number;
  readonly hasImplements: boolean;
  readonly fields: string[];
  readonly methods: Method[];
}
interface Method {
  readonly name: string;
  readonly start: number;
  readonly nameAt: number;
  readonly paramsOpen: number;
  readonly paramsClose: number;
  readonly bodyOpen: number;
  readonly line: number;
}
interface Read {
  readonly file: SourceFile;
  readonly toks: Tok[];
  readonly match: Map<number, number>;
  readonly classes: Cls[];
}

const MODIFIER = new Set(['public', 'protected', 'private', 'static', 'final', 'abstract', 'synchronized', 'native', 'strictfp', 'transient', 'volatile', 'default', 'sealed']);
const QUIET = new Set(['equals', 'hashCode', 'toString', 'compareTo', 'finalize', 'clone']);

function readFile(file: SourceFile): Read {
  const toks = tokenizeSource(file.content, 'java');
  const match = new Map<number, number>();
  const st: number[] = [];
  toks.forEach((t, k) => {
    if (t.kind !== 'punct') return;
    if (t.t === '(' || t.t === '[' || t.t === '{') st.push(k);
    else if (t.t === ')' || t.t === ']' || t.t === '}') {
      const o = st.pop();
      if (o !== undefined) {
        match.set(o, k);
        match.set(k, o);
      }
    }
  });
  const at = (k: number) => toks[k]?.t ?? '';
  const classes: Cls[] = [];

  /** Past annotations: `@Name` and `@Name(…)`. */
  const pastNotes = (k: number): number => {
    while (at(k) === '@' && at(k + 1) !== 'interface') {
      k += 2;
      while (at(k) === '.') k += 2;
      if (at(k) === '(') k = (match.get(k) ?? k) + 1;
    }
    return k;
  };
  const typeAt = (k: number): boolean => ['class', 'interface', 'enum'].includes(at(k)) || (at(k) === 'record' && toks[k + 1]?.kind === 'id' && (at(k + 2) === '(' || at(k + 2) === '<'));

  function declaration(k: number): number {
    const kind = at(k) as Cls['kind'];
    const name = at(k + 1);
    let j = k + 2;
    const fields: string[] = [];
    let parent: string | null = null;
    let hasImplements = false;
    let implementsAt = -1;
    while (j < toks.length && at(j) !== '{') {
      if (at(j) === '(') {
        const end = match.get(j) ?? j;
        for (const p of segments(j + 1, end)) fields.push(p);
        j = end;
      } else if (at(j) === 'extends' && parent === null && kind === 'class' && depthOfAngles(k + 2, j) === 0) parent = at(j + 1);
      else if (at(j) === 'implements') {
        hasImplements = true;
        implementsAt = j + 1;
      }
      j++;
    }
    const open = j;
    const close = match.get(open) ?? toks.length - 1;
    const c: Cls = { name, kind, parent, open, close, line: toks[k]?.line ?? 1, implementsAt: hasImplements ? implementsAt : open, hasImplements, fields, methods: [] };
    classes.push(c);
    if (kind !== 'enum') members(c);
    return close + 1;
  }
  const depthOfAngles = (from: number, to: number): number => {
    let d = 0;
    for (let k = from; k < to; k++) for (const ch of at(k)) if (toks[k]!.kind === 'punct') d += ch === '<' ? 1 : ch === '>' ? -1 : 0;
    return d;
  };
  /** The last name of each comma-separated part: parameter or component names. */
  function segments(from: number, to: number): string[] {
    const out: string[] = [];
    let last = '';
    let angle = 0;
    for (let k = from; k < to; k++) {
      const t = toks[k]!;
      if (t.t === '(' || t.t === '[') {
        k = match.get(k) ?? k;
        continue;
      }
      if (t.kind === 'punct' && /^[<>]+$/.test(t.t)) for (const ch of t.t) angle += ch === '<' ? 1 : -1;
      else if (t.t === ',' && angle === 0) {
        out.push(last);
        last = '';
      } else if (t.kind === 'id' && angle === 0) last = t.t;
    }
    if (last !== '') out.push(last);
    return out;
  }

  function members(c: Cls): void {
    let k = c.open + 1;
    while (k < c.close) {
      if (at(k) === ';') {
        k++;
        continue;
      }
      const start = k;
      let j = pastNotes(k);
      let isStatic = false;
      while (MODIFIER.has(at(j)) || at(j) === '@') {
        if (at(j) === '@' && at(j + 1) === 'interface') break;
        if (at(j) === '@') {
          j = pastNotes(j);
          continue;
        }
        if (at(j) === 'static') isStatic = true;
        j++;
      }
      if (at(j) === '{') {
        k = (match.get(j) ?? j) + 1;
        continue;
      }
      if (typeAt(j)) {
        k = declaration(j);
        continue;
      }
      // Up to the first `(`, `=`, `;`, `,` or `{` that is not inside a type's angle brackets.
      let e = j;
      let angle = 0;
      while (e < c.close) {
        const t = toks[e]!;
        if (t.kind === 'punct' && /^[<>]+$/.test(t.t)) for (const ch of t.t) angle += ch === '<' ? 1 : -1;
        else if (angle === 0 && ['(', '=', ';', ',', '{'].includes(t.t)) break;
        e++;
      }
      if (at(e) === '{') {
        // A record's short constructor: `Name { … }`.
        k = (match.get(e) ?? e) + 1;
        continue;
      }
      if (at(e) === '(') {
        const pc = match.get(e) ?? e;
        let b = pc + 1;
        while (b < c.close && at(b) !== '{' && at(b) !== ';') b++;
        const name = at(e - 1);
        if (at(b) === '{') {
          const end = match.get(b) ?? b;
          const getter = pc === e + 1 && at(b + 1) === 'return' && (at(b + 3) === ';' ? end === b + 4 : at(b + 2) === 'this' && at(b + 3) === '.' && at(b + 5) === ';' && end === b + 6);
          if (!isStatic && name !== c.name && !QUIET.has(name) && !getter && c.kind !== 'interface') c.methods.push({ name, start, nameAt: e - 1, paramsOpen: e, paramsClose: pc, bodyOpen: b, line: toks[e - 1]!.line });
          k = end + 1;
        } else k = b + 1;
        continue;
      }
      // A field, or several: `int a = 1, b;`
      const names = [at(e - 1) === ']' ? at((match.get(e - 1) ?? e) - 1) : at(e - 1)];
      while (e < c.close && at(e) !== ';') {
        if (at(e) === '(' || at(e) === '{' || at(e) === '[') e = match.get(e) ?? e;
        else if (at(e) === ',' && toks[e + 1]?.kind === 'id' && [',', ';', '='].includes(at(e + 2)) && depthOfAngles(j, e) === 0) names.push(at(e + 1));
        e++;
      }
      if (!isStatic && c.kind === 'class') c.fields.push(...names.filter((n) => /^[A-Za-z_$]/.test(n)));
      k = e + 1;
    }
  }

  let k = 0;
  while (k < toks.length) {
    if (typeAt(k)) k = declaration(k);
    else k++;
  }
  return { file, toks, match, classes };
}

export interface WatchedJava {
  readonly files: SourceFile[];
  /** The line each class starts on, in the files joined in order. */
  readonly lines: ReadonlyMap<string, number>;
  readonly classes: ReadonlyArray<string>;
}

/** The learner's files, reporting. Lines are counted through the files joined in order with a line break. */
export function watchJava(files: ReadonlyArray<SourceFile>): WatchedJava {
  const read = files.map(readFile);
  const byName = new Map(read.flatMap((r) => r.classes.map((c) => [c.name, c] as const)));
  const thrown = (c: Cls): boolean => {
    for (let p = c.parent, n = 0; p !== null && n < 20; n++) {
      if (/(Exception|Error|Throwable)$/.test(p)) return true;
      p = byName.get(p)?.parent ?? null;
    }
    return false;
  };
  const watched = new Set([...byName.values()].filter((c) => (c.kind === 'class' || c.kind === 'record') && !thrown(c)).map((c) => c.name));
  const lines = new Map<string, number>();
  let offset = 0;
  const out = read.map(({ file, toks, match, classes }): SourceFile => {
    const src = file.content;
    const edits: Array<{ at: number; end: number; text: string }> = [];
    const put = (at: number, text: string, end = at) => edits.push({ at, end, text });
    const endOf = (k: number) => toks[k]!.start + toks[k]!.t.length;
    const text = (from: number, to: number) => toks.slice(from, to).map((t) => t.t).join(' ');
    for (const c of classes) {
      if (!watched.has(c.name)) continue;
      lines.set(c.name, offset + c.line);
      put(toks[c.implementsAt]!.start, c.hasImplements ? 'OdyObj, ' : 'implements OdyObj ');
      const up = c.parent !== null && watched.has(c.parent) ? 'super.odyFields(f); ' : '';
      put(endOf(c.open), ` public String odyName() { return "${c.name}"; } public void odyFields(java.util.List<Object> f) { ${up}${c.fields.map((n) => `f.add("${n}"); f.add(this.${n}); `).join('')}} `);
      c.methods.forEach((m, i) => {
        const twin = `ody${String(i)}_${m.name}`;
        const own: string[] = [];
        let last = '';
        let angle = 0;
        for (let k = m.paramsOpen + 1; k < m.paramsClose; k++) {
          const t = toks[k]!;
          if (t.t === '(' || t.t === '[') k = match.get(k) ?? k;
          else if (t.kind === 'punct' && /^[<>]+$/.test(t.t)) for (const ch of t.t) angle += ch === '<' ? 1 : -1;
          else if (t.t === ',' && angle === 0) own.push(last);
          else if (t.kind === 'id' && angle === 0) last = t.t;
        }
        if (m.paramsClose > m.paramsOpen + 1) own.push(last);
        // The modifiers stay on the wrapper; the method's own text becomes a private twin.
        let type = m.start;
        for (;;) {
          if (toks[type]!.t === '@') {
            type += 2;
            while (toks[type]?.t === '.') type += 2;
            if (toks[type]?.t === '(') type = (match.get(type) ?? type) + 1;
          } else if (MODIFIER.has(toks[type]!.t)) type++;
          else break;
        }
        // Past the method's own type parameters, to its return type.
        let ret = type;
        if (toks[ret]!.t === '<') {
          let d = 0;
          do {
            for (const ch of toks[ret]!.t) d += ch === '<' ? 1 : ch === '>' ? -1 : 0;
            ret++;
          } while (d > 0);
        }
        const returns = text(ret, m.nameAt);
        const call = `${twin}(${own.join(', ')})`;
        const told = `this, "${m.name}", ${String(offset + m.line)}`;
        const body = returns === 'void' ? `${call}; OdyW.done(${told});` : `${returns} odyAnswer = ${call}; OdyW.back(${told}, odyAnswer); return odyAnswer;`;
        put(toks[m.start]!.start, `${text(m.start, m.bodyOpen)} { OdyW.call(${told}, new Object[] { ${own.join(', ')} }); try { ${body} } catch (RuntimeException | Error odyThrown) { OdyW.threw(${told}, odyThrown); throw odyThrown; } } `);
        // The twin's header: nothing but its type, its own name, and what follows.
        for (let k = m.start; k < type; k++) put(toks[k]!.start, '', endOf(k));
        put(toks[type]!.start, 'private ');
        put(toks[m.nameAt]!.start, twin, endOf(m.nameAt));
      });
    }
    toks.forEach((t, k) => {
      if (t.t !== 'new' || t.kind !== 'id' || toks[k - 1]?.t === '.' || toks[k - 1]?.t === '::') return;
      let j = k + 1;
      while (toks[j + 1]?.t === '.') j += 2;
      if (!watched.has(toks[j]?.t ?? '')) return;
      let o = j + 1;
      if (toks[o]?.t === '<') {
        let d = 0;
        do {
          for (const ch of toks[o]!.t) d += ch === '<' ? 1 : ch === '>' ? -1 : 0;
          o++;
        } while (d > 0 && o < toks.length);
      }
      if (toks[o]?.t !== '(') return;
      let end = match.get(o);
      if (end === undefined) return;
      if (toks[end + 1]?.t === '{') end = match.get(end + 1) ?? end;
      put(t.start, 'OdyW.made(');
      put(endOf(end), ')');
    });
    let code = '';
    let pos = 0;
    edits
      .map((e, i) => ({ ...e, i }))
      .sort((a, b) => a.at - b.at || a.end - b.end || a.i - b.i)
      .forEach((e) => {
        code += src.slice(pos, e.at) + e.text;
        pos = Math.max(pos, e.end);
      });
    offset += src.split('\n').length;
    return { name: file.name, content: code + src.slice(pos) };
  });
  return { files: out, lines, classes: [...watched] };
}

/** The watcher the rewritten classes report to. */
export const ODY_OBJ = 'public interface OdyObj { String odyName(); void odyFields(java.util.List<Object> f); }\n';
export const ODY_WATCH = String.raw`import java.util.*;

final class OdyW {
  static final int MAX = 600;
  static final StringBuilder steps = new StringBuilder();
  static int n = 0;
  static boolean cut = false;
  static final IdentityHashMap<Object, Integer> ids = new IdentityHashMap<>();
  static final ArrayList<OdyObj> all = new ArrayList<>();
  static final ArrayList<String> last = new ArrayList<>();
  static final ArrayList<Integer> stack = new ArrayList<>();

  static int id(OdyObj o) {
    Integer had = ids.get(o);
    if (had != null) return had;
    int id = all.size();
    ids.put(o, id);
    all.add(o);
    last.add(null);
    return id;
  }
  static String clip(String t, int room) { return t.length() > room ? t.substring(0, room - 1) + "\u2026" : t; }
  static String many(int k, String one, String more) { return k == 0 ? "empty" : k + " " + (k == 1 ? one : more); }
  static boolean plain(Object v) { return v == null || v instanceof String || v instanceof Number || v instanceof Boolean || v instanceof Character || v instanceof Enum; }
  static String say(Object v, int room) {
    if (v == null) return "null";
    if (v instanceof Enum) return clip(((Enum<?>) v).name(), room);
    if (v instanceof OdyObj) return ((OdyObj) v).odyName() + " " + (id((OdyObj) v) + 1);
    if (plain(v)) return clip(String.valueOf(v), room);
    if (v instanceof Optional) return ((Optional<?>) v).isPresent() ? say(((Optional<?>) v).get(), room) : "nothing";
    if (v instanceof Map) return many(((Map<?, ?>) v).size(), "entry", "entries");
    if (v instanceof Set) return many(((Set<?>) v).size(), "entry", "entries");
    if (v instanceof Collection) {
      Collection<?> c = (Collection<?>) v;
      if (c.isEmpty() || c.size() > 4) return many(c.size(), "item", "items");
      StringBuilder b = new StringBuilder();
      for (Object x : c) {
        if (!plain(x)) return many(c.size(), "item", "items");
        if (b.length() > 0) b.append(", ");
        b.append(say(x, 12));
      }
      return clip(b.toString(), room);
    }
    if (v instanceof Object[]) return many(((Object[]) v).length, "item", "items");
    if (v instanceof int[]) return many(((int[]) v).length, "item", "items");
    if (v instanceof long[]) return many(((long[]) v).length, "item", "items");
    if (v instanceof boolean[]) return many(((boolean[]) v).length, "item", "items");
    if (v instanceof char[]) return many(((char[]) v).length, "item", "items");
    if (v instanceof double[]) return many(((double[]) v).length, "item", "items");
    if (v instanceof Op) return clip(((Op) v).op, room);
    if (v instanceof CharSequence) return clip(v.toString(), room);
    return "an object";
  }
  static String fields(OdyObj o) {
    ArrayList<Object> f = new ArrayList<>();
    o.odyFields(f);
    StringBuilder b = new StringBuilder("[");
    for (int i = 0; i + 1 < f.size(); i += 2) {
      if (i > 0) b.append(',');
      b.append('[').append(Json.quote((String) f.get(i))).append(',').append(Json.quote(say(f.get(i + 1), 22))).append(']');
    }
    return b.append(']').toString();
  }
  static String inside(OdyObj o) {
    ArrayList<Object> f = new ArrayList<>();
    o.odyFields(f);
    StringBuilder b = new StringBuilder("[");
    for (int i = 0; i + 1 < f.size(); i += 2) {
      Object v = f.get(i + 1);
      ArrayList<String> e = new ArrayList<>();
      if (v instanceof Map) for (Map.Entry<?, ?> x : ((Map<?, ?>) v).entrySet()) e.add("[" + Json.quote(say(x.getKey(), 22)) + "," + Json.quote(say(x.getValue(), 22)) + "]");
      else if (v instanceof Collection) for (Object x : (Collection<?>) v) e.add("[\"\"," + Json.quote(say(x, 22)) + "]");
      else if (v instanceof Object[]) for (Object x : (Object[]) v) e.add("[\"\"," + Json.quote(say(x, 22)) + "]");
      if (e.isEmpty()) continue;
      if (b.length() > 1) b.append(',');
      b.append('[').append(Json.quote((String) f.get(i))).append(",[");
      for (int j = Math.max(0, e.size() - 8); j < e.size(); j++) { if (b.charAt(b.length() - 1) != '[') b.append(','); b.append(e.get(j)); }
      b.append("]]");
    }
    return b.append(']').toString();
  }
  static void add(String event, int line) {
    if (n >= MAX) { cut = true; return; }
    if (n++ > 0) steps.append(',');
    steps.append("{\"event\":{").append(event).append("},\"line\":").append(line).append(",\"changed\":[");
    boolean first = true;
    // The list can grow while it is read: naming a held object gives it a number.
    for (int i = 0; i < all.size(); i++) {
      OdyObj o = all.get(i);
      String now = fields(o) + ",\"inside\":" + inside(o);
      if (now.equals(last.get(i))) continue;
      last.set(i, now);
      if (!first) steps.append(',');
      first = false;
      steps.append("{\"id\":").append(i).append(",\"cls\":").append(Json.quote(o.odyName())).append(",\"fields\":").append(now).append('}');
    }
    steps.append("]}");
  }
  static Integer from() { return stack.isEmpty() ? null : stack.get(stack.size() - 1); }
  static String who(String kind, Integer from, int to, String method) { return "\"kind\":\"" + kind + "\",\"from\":" + from + ",\"to\":" + to + ",\"method\":" + Json.quote(method); }
  static <T> T made(T o) {
    if (o instanceof OdyObj && !ids.containsKey(o)) add("\"kind\":\"new\",\"id\":" + id((OdyObj) o), 0);
    return o;
  }
  static void call(OdyObj o, String method, int line, Object[] args) {
    int to = id(o);
    Integer from = from();
    if (from == null || from != to) {
      StringBuilder b = new StringBuilder();
      for (int i = 0; i < args.length; i++) { if (i > 0) b.append(", "); b.append(say(args[i], 20)); }
      add(who("call", from, to, method) + ",\"args\":" + Json.quote(clip(b.toString(), 44)), line);
    }
    stack.add(to);
  }
  static void end(OdyObj o, String method, int line, String value, boolean threw) {
    int to = stack.remove(stack.size() - 1);
    Integer from = from();
    if (from == null || from != to) add(who("return", from, to, method) + ",\"value\":" + Json.quote(value) + ",\"threw\":" + threw, line);
  }
  static void done(OdyObj o, String method, int line) { end(o, method, line, "nothing", false); }
  static void back(OdyObj o, String method, int line, Object value) { end(o, method, line, say(value, 60), false); }
  static void threw(OdyObj o, String method, int line, Throwable e) { end(o, method, line, clip(e.getMessage() == null ? "an error" : e.getMessage(), 80), true); }

  /** The script, saying when the program takes its next request. */
  static final class Script extends AbstractList<Op> implements RandomAccess {
    final List<Op> ops;
    final boolean[] seen;
    Script(List<Op> ops) { this.ops = ops; this.seen = new boolean[ops.size()]; }
    public int size() { return ops.size(); }
    public Op get(int i) {
      if (i >= 0 && i < seen.length && !seen[i] && stack.isEmpty()) { seen[i] = true; OdyW.add("\"kind\":\"op\",\"index\":" + i, 0); }
      return ops.get(i);
    }
  }
  static String out() { return "\n@@ODYSSEY-OBJ@@{\"steps\":[" + steps + "],\"cut\":" + cut + "}\n"; }
}
`;
