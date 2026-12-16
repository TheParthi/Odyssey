/**
 * The small runtimes the source rewriter's calls land in (rewriter.ts): `Ody` for Java and namespace
 * `ody` for C++. A step records the line and the watched variables as ShownValue JSON (trace mode),
 * or only counts (count mode). After the answer the harness prints the same trace block as Python:
 * `@@ODYSSEY-TRACE@@`, then `{"steps":[…],"cut":…}` (trace mode), then `@@ODYSSEY-STEPS@@ <count>`.
 * Java uses no reflection (TeaVM): an object it cannot open shows its class name.
 */

/** Java: Ody.java. `mode` is 1 for trace and 2 for count. */
export const JAVA_ODY = String.raw`import java.util.*;

/** A class of the learner's that links to itself: the rewriter gives it this, since TeaVM has no reflection. */
interface OdyLinked {
    /** {value, next} or {value, left, right}. */
    Object[] odyNode();
}

final class Ody {
    // ODY_GENERATED_SHOW
    static final int CAP = 2000;
    static int mode = 0;
    static long count = 0;
    static int n = 0;
    static boolean cut = false;
    static final HashMap<String, String> lastVars = new HashMap<>();
    static final StringBuilder steps = new StringBuilder();

    static int depth = 0;
    static String fn = "solve";
    static final ArrayList<String> names = new ArrayList<>();

    static void tick() { count++; }

    /* Node identity for list and tree pictures: one id per object for the whole run. */
    static final int HEAP_LIMIT = 40;
    static final int HEAP_BUDGET = 300000;
    static final int STEPS_BUDGET = 700000;
    static final IdentityHashMap<Object, Integer> ids = new IdentityHashMap<>();
    static final ArrayList<Object> nodes = new ArrayList<>();
    static boolean nodeCut = false;
    static boolean heapFull = false;
    static int heapChars = 0;
    static String lastNodes = "";

    static Object[] node(Object v) {
        if (v instanceof OdyLinked) return ((OdyLinked) v).odyNode();
        return generatedNode(v);
    }

    /** Marks odyNode() of a trie node: { KIDS, ends a word, the children array or map }. */
    static final Object KIDS = new Object();

    static void trieNode(StringBuilder all, int id, Object[] f) {
        all.append("{\"id\":").append(id).append(",\"val\":\"\",\"kids\":[");
        boolean first = true;
        if (f[2] instanceof Object[]) {
            Object[] a = (Object[]) f[2];
            for (int i = 0; i < a.length && i < 64; i++) {
                int child = reg(a[i]);
                if (child < 0) continue;
                if (!first) all.append(',');
                first = false;
                all.append('[');
                str(all, String.valueOf(i));
                all.append(',').append(child).append(']');
            }
        } else if (f[2] instanceof Map) {
            int i = 0;
            for (Map.Entry<?, ?> e : ((Map<?, ?>) f[2]).entrySet()) {
                if (i++ >= 64) break;
                int child = reg(e.getValue());
                if (child < 0) continue;
                if (!first) all.append(',');
                first = false;
                all.append('[');
                str(all, String.valueOf(e.getKey()));
                all.append(',').append(child).append(']');
            }
        }
        all.append("],\"end\":").append(Boolean.TRUE.equals(f[1])).append('}');
    }

    static int reg(Object v) {
        if (v == null) return -1;
        Integer had = ids.get(v);
        if (had != null) return had;
        if (node(v) == null) return -1;
        if (nodes.size() >= HEAP_LIMIT) { nodeCut = true; return -1; }
        int id = nodes.size();
        ids.put(v, id);
        nodes.add(v);
        return id;
    }

    /** Node ids held in a queue, a stack, a list or a map. */
    static void inside(Object v, int depth, ArrayList<Integer> out, int[] budget) {
        if (v == null || budget[0]-- <= 0) return;
        int id = reg(v);
        if (id >= 0) { out.add(id); return; }
        if (depth >= 2) return;
        if (v instanceof Object[]) {
            Object[] a = (Object[]) v;
            for (int i = 0; i < a.length && i < 100; i++) inside(a[i], depth + 1, out, budget);
        } else if (v instanceof Collection) {
            int i = 0;
            for (Object x : (Collection<?>) v) { if (i++ >= 100) break; inside(x, depth + 1, out, budget); }
        } else if (v instanceof Map) {
            int i = 0;
            for (Map.Entry<?, ?> e : ((Map<?, ?>) v).entrySet()) {
                if (i++ >= 100) break;
                inside(e.getKey(), depth + 1, out, budget);
                inside(e.getValue(), depth + 1, out, budget);
            }
        }
    }

    static void nodeValue(StringBuilder b, Object v) {
        if (v instanceof Double || v instanceof Float) {
            double d = ((Number) v).doubleValue();
            if (Double.isNaN(d) || Double.isInfinite(d)) str(b, num(d)); else b.append(num(d));
        } else if (v instanceof Number) b.append(v.toString());
        else if (v instanceof CharSequence || v instanceof Character) {
            String s = v.toString();
            str(b, s.length() <= 8 ? s : s.substring(0, 7) + "\u2026");
        } else if (v == null || v instanceof Boolean) str(b, String.valueOf(v));
        else str(b, "\u2026");
    }

    /** The nodes now and which variables hold them, or null when the program holds no node. */
    static String heap(Object[] nv) {
        StringBuilder r = new StringBuilder();
        StringBuilder g = new StringBuilder();
        int[] budget = { 1000 };
        for (int i = 0; nv != null && i + 1 < nv.length; i += 2) {
            Object v = nv[i + 1];
            int id = reg(v);
            if (id >= 0) {
                if (r.length() > 0) r.append(',');
                r.append('[');
                str(r, String.valueOf(nv[i]));
                r.append(',').append(id).append(']');
                continue;
            }
            if (!(v instanceof Object[] || v instanceof Collection || v instanceof Map)) continue;
            ArrayList<Integer> found = new ArrayList<>();
            inside(v, 0, found, budget);
            if (found.isEmpty()) continue;
            if (g.length() > 0) g.append(',');
            g.append('[');
            str(g, String.valueOf(nv[i]));
            g.append(",[");
            for (int k = 0; k < found.size(); k++) { if (k > 0) g.append(','); g.append(found.get(k).intValue()); }
            g.append("]]");
        }
        if (nodes.isEmpty()) return null;
        StringBuilder all = new StringBuilder();
        // The list grows while it is walked: following a link registers the node it leads to.
        for (int i = 0; i < nodes.size(); i++) {
            Object[] f = node(nodes.get(i));
            if (i > 0) all.append(',');
            if (f[0] == KIDS) { trieNode(all, i, f); continue; }
            all.append("{\"id\":").append(i).append(",\"val\":");
            nodeValue(all, f[0]);
            for (int k = 1; k < f.length; k++) {
                all.append(f.length == 2 ? ",\"next\":" : k == 1 ? ",\"left\":" : ",\"right\":");
                if (f[k] == null) all.append("null"); else all.append(reg(f[k]));
            }
            all.append('}');
        }
        String text = all.toString();
        StringBuilder b = new StringBuilder("{\"r\":[").append(r).append("],\"g\":[").append(g).append("],\"c\":").append(nodeCut ? "true" : "false");
        // The nodes are sent only when they changed.
        if (!text.equals(lastNodes)) b.append(",\"n\":[").append(text).append(']');
        lastNodes = text;
        return b.append('}').toString();
    }

    static void addHeap(Object[] nv) {
        String h = heapFull ? null : heap(nv);
        if (h != null) {
            heapChars += h.length();
            if (heapChars > HEAP_BUDGET) heapFull = true; else steps.append(",\"h\":").append(h);
        }
        if (heapFull) steps.append(",\"x\":\"full\"");
    }

    static boolean full() {
        if (n < CAP && steps.length() < STEPS_BUDGET) return false;
        if (!cut) { cut = true; cutAt = count; }
        return true;
    }

    /** Thrown to end a run that goes on long after its record is full (an endless loop, usually). The harness catches it and prints the record. */
    static final class Stop extends Error {
        Stop() { super("the run went on too long"); }
    }
    static long cutAt = 0;
    static final long RUNAWAY = 200000;

    /** The learner's code entered a function: the trace's call step, and the real stack depth. */
    static void enter(String name, int line, String params) {
        names.add(fn);
        fn = name;
        depth++;
        mark("call", line, params);
    }

    /** It left one, by any path (the finally block runs on a return, a break or an exception). */
    static void exit(int line) {
        mark("return", line, null);
        depth--;
        fn = names.isEmpty() ? "solve" : names.remove(names.size() - 1);
    }

    static void mark(String kind, int line, String params) {
        if (mode != 1 || full()) return;
        if (n > 0) steps.append(',');
        n++;
        steps.append("{\"l\":").append(line).append(",\"k\":\"").append(kind).append("\",\"f\":");
        str(steps, fn);
        steps.append(",\"d\":").append(depth).append(",\"v\":[]");
        if (params != null) steps.append(",\"p\":").append(params);
        addHeap(null);
        steps.append('}');
    }

    static void step(int line, Object... nv) {
        count++;
        if (mode != 1) return;
        if (full()) {
            if (count - cutAt > RUNAWAY) throw new Stop();
            return;
        }
        if (n > 0) steps.append(',');
        n++;
        steps.append("{\"l\":").append(line).append(",\"k\":\"line\",\"f\":");
        str(steps, fn);
        steps.append(",\"d\":").append(Math.max(1, depth)).append(",\"v\":[");
        for (int i = 0; i + 1 < nv.length; i += 2) {
            if (i > 0) steps.append(',');
            steps.append('[');
            str(steps, String.valueOf(nv[i]));
            // A variable that still holds what it held is written by name alone, so a big input is not repeated at every step.
            StringBuilder held = new StringBuilder();
            show(held, nv[i + 1], 0, new IdentityHashMap<Object, Boolean>());
            String now = held.toString();
            if (!now.equals(lastVars.put(String.valueOf(nv[i]), now))) steps.append(',').append(now);
            steps.append(']');
        }
        steps.append(']');
        addHeap(nv);
        steps.append('}');
    }

    static void str(StringBuilder b, String s) {
        b.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c == '\n') b.append("\\n");
            else if (c == '\r') b.append("\\r");
            else if (c == '\t') b.append("\\t");
            else if (c < 0x20) { String h = Integer.toHexString(c); b.append("\\u"); for (int k = h.length(); k < 4; k++) b.append('0'); b.append(h); }
            else b.append(c);
        }
        b.append('"');
    }

    static void prim(StringBuilder b, String text) { b.append("{\"kind\":\"primitive\",\"text\":"); str(b, text); b.append('}'); }

    static String num(double d) {
        if (Double.isNaN(d)) return "NaN";
        if (Double.isInfinite(d)) return d > 0 ? "Infinity" : "-Infinity";
        if (d == Math.rint(d) && Math.abs(d) < 1e15) return Long.toString((long) d);
        return Double.toString(d);
    }

    static void items(StringBuilder b, Object[] xs, int total, int depth, IdentityHashMap<Object, Boolean> seen) {
        b.append("{\"kind\":\"array\",\"items\":[");
        for (int i = 0; i < xs.length; i++) { if (i > 0) b.append(','); show(b, xs[i], depth + 1, seen); }
        b.append("],\"more\":").append(Math.max(0, total - xs.length)).append('}');
    }

    static void show(StringBuilder b, Object v, int depth, IdentityHashMap<Object, Boolean> seen) {
        if (v == null) { prim(b, "null"); return; }
        if (v instanceof Boolean) { prim(b, ((Boolean) v) ? "true" : "false"); return; }
        if (v instanceof Double || v instanceof Float) { prim(b, num(((Number) v).doubleValue())); return; }
        if (v instanceof Number) { prim(b, v.toString()); return; }
        if (v instanceof Character) { StringBuilder s = new StringBuilder(); str(s, v.toString()); prim(b, s.toString()); return; }
        if (v instanceof CharSequence) { StringBuilder s = new StringBuilder(); str(s, v.toString()); prim(b, s.toString()); return; }
        if (seen.containsKey(v)) { b.append("{\"kind\":\"seen\",\"text\":"); str(b, v.getClass().getSimpleName()); b.append('}'); return; }
        if (depth >= 3) { b.append("{\"kind\":\"seen\",\"text\":\"...\"}"); return; }
        seen.put(v, Boolean.TRUE);
        try {
            if (v instanceof int[]) { int[] a = (int[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof long[]) { long[] a = (long[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof double[]) { double[] a = (double[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof boolean[]) { boolean[] a = (boolean[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof char[]) { char[] a = (char[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof byte[]) { byte[] a = (byte[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof short[]) { short[] a = (short[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof float[]) { float[] a = (float[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof Object[]) { Object[] a = (Object[]) v; Object[] xs = new Object[Math.min(20, a.length)]; for (int i = 0; i < xs.length; i++) xs[i] = a[i]; items(b, xs, a.length, depth, seen); return; }
            if (v instanceof Collection) {
                Collection<?> c = (Collection<?>) v;
                Object[] xs = new Object[Math.min(20, c.size())];
                int i = 0;
                for (Object x : c) { if (i >= xs.length) break; xs[i++] = x; }
                items(b, xs, c.size(), depth, seen);
                return;
            }
            if (v instanceof Map) {
                Map<?, ?> m = (Map<?, ?>) v;
                b.append("{\"kind\":\"object\",\"className\":null,\"entries\":[");
                int i = 0;
                for (Map.Entry<?, ?> e : m.entrySet()) {
                    if (i >= 20) break;
                    if (i > 0) b.append(',');
                    b.append('[');
                    str(b, String.valueOf(e.getKey()));
                    b.append(',');
                    show(b, e.getValue(), depth + 1, seen);
                    b.append(']');
                    i++;
                }
                b.append("],\"more\":").append(Math.max(0, m.size() - 20)).append('}');
                return;
            }
            if (v instanceof Map.Entry) {
                Map.Entry<?, ?> e = (Map.Entry<?, ?>) v;
                items(b, new Object[] { e.getKey(), e.getValue() }, 2, depth, seen);
                return;
            }
            if (showKnown(b, v, depth, seen)) return;
            // A record says what it holds. Any other class is named only: its toString is the learner's code, and is not run here.
            if (v instanceof Record) {
                String said = v.toString();
                if (said != null) { prim(b, said.length() > 80 ? said.substring(0, 79) + "]" : said); return; }
            }
            String kind = v.getClass().getSimpleName();
            prim(b, kind == null || kind.isEmpty() ? "object" : kind);
        } finally {
            seen.remove(v);
        }
    }

    /** Opens the types the harness generated (TreeNode, ListNode, a record …): no reflection. */
    static boolean showKnown(StringBuilder b, Object v, int depth, IdentityHashMap<Object, Boolean> seen) {
        return showGenerated(b, v, depth, seen);
    }

    static void entries(StringBuilder b, String cls, String[] names, Object[] vals, int depth, IdentityHashMap<Object, Boolean> seen) {
        b.append("{\"kind\":\"object\",\"className\":");
        str(b, cls);
        b.append(",\"entries\":[");
        for (int i = 0; i < names.length; i++) {
            if (i > 0) b.append(',');
            b.append('[');
            str(b, names[i]);
            b.append(',');
            show(b, vals[i], depth + 1, seen);
            b.append(']');
        }
        b.append("],\"more\":0}");
    }

    static String out() {
        StringBuilder b = new StringBuilder();
        b.append("\n@@ODYSSEY-TRACE@@\n");
        if (mode == 1) b.append("{\"steps\":[").append(steps).append("],\"cut\":").append(cut ? "true" : "false").append("}\n");
        b.append("@@ODYSSEY-STEPS@@ ").append(count).append('\n');
        return b.toString();
    }
}
`;

/** C++: namespace ody, put in the prelude before the learner's code. `mode_` is 1 for trace, 2 for count. */
export const CPP_ODY = String.raw`#include <string>
#include <type_traits>
#include <initializer_list>
#include <cstdlib>
#include <cstdint>
#include <map>
#include <new>
#include <vector>
#include <stack>
#include <queue>
namespace ody {
inline int mode_ = 0;
inline long long count_ = 0;
inline int n_ = 0;
inline bool cut_ = false;
inline std::string steps_;
constexpr int CAP = 2000;
/** One watched variable: what it shows, and the node or nodes it holds. */
struct V { const char* name; std::string json; int ref = -1; std::vector<int> group{}; const void* value = nullptr; };
inline void str(std::string& o, const std::string& s) {
  o += '"';
  for (unsigned char c : s) {
    if (c == '"' || c == '\\') { o += '\\'; o += static_cast<char>(c); }
    else if (c == '\n') o += "\\n";
    else if (c == '\r') o += "\\r";
    else if (c == '\t') o += "\\t";
    else if (c < 0x20) { char h[8]; std::snprintf(h, sizeof h, "\\u%04x", c); o += h; }
    else o += static_cast<char>(c);
  }
  o += '"';
}
inline std::string prim(const std::string& t) { std::string o = "{\"kind\":\"primitive\",\"text\":"; str(o, t); o += '}'; return o; }
// A whole number as text. std::to_string has no 128-bit form, so a wider number is written digit by digit.
template <class T> std::string intText(T x) {
  if constexpr (sizeof(T) <= 8) return std::to_string(x);
  else {
    if (x == 0) return "0";
    const bool neg = x < 0;
    std::string d;
    while (x != 0) { int r = static_cast<int>(x % 10); if (r < 0) r = -r; d += static_cast<char>('0' + r); x /= 10; }
    if (neg) d += '-';
    return std::string(d.rbegin(), d.rend());
  }
}
inline std::string numText(double d) {
  if (std::isnan(d)) return "NaN";
  if (std::isinf(d)) return d > 0 ? "Infinity" : "-Infinity";
  if (d == std::floor(d) && std::fabs(d) < 1e15) return std::to_string(static_cast<long long>(d));
  char b[32]; std::snprintf(b, sizeof b, "%.17g", d); return b;
}
/*
 * Node identity for list and tree pictures: an address is a node for as long as it is alive. The
 * program's own operator new and delete (below) say which memory is alive, so a freed or
 * uninitialised pointer is never followed.
 */
template <class T> struct Malloc {
  using value_type = T;
  Malloc() = default;
  template <class U> Malloc(const Malloc<U>&) {}
  T* allocate(std::size_t n) { return static_cast<T*>(std::malloc(n * sizeof(T))); }
  void deallocate(T* p, std::size_t) { std::free(p); }
  friend bool operator==(const Malloc&, const Malloc&) { return true; }
};
inline std::map<std::uintptr_t, std::size_t, std::less<std::uintptr_t>, Malloc<std::pair<const std::uintptr_t, std::size_t>>> blocks_;
struct Rec {
  std::uintptr_t at;
  std::size_t size;
  /** 0 for a heap node; for a node that is itself a local variable, the depth of the call that owns it. */
  int local;
  bool dead;
  bool tree;
  void (*read)(const void*, std::string&, const void* (&)[2]);
  int (*follow)(const void*);
  /** Set for a trie node, which has children instead of links. */
  void (*kids)(const void*, std::string&, bool&);
};
constexpr int HEAP_LIMIT = 40;
constexpr std::size_t HEAP_BUDGET = 300000;
constexpr std::size_t STEPS_BUDGET = 700000;
inline Rec recs_[HEAP_LIMIT];
inline int nrec_ = 0;
inline bool nodeCut_ = false;
inline bool hidden_ = false;
inline bool heapFull_ = false;
inline std::size_t heapChars_ = 0;
inline std::string lastNodes_;
inline void freed(void* p) {
  auto it = blocks_.find(reinterpret_cast<std::uintptr_t>(p));
  if (it == blocks_.end()) return;
  const std::uintptr_t from = it->first;
  const std::uintptr_t to = from + it->second;
  blocks_.erase(it);
  for (int i = 0; i < nrec_; i++) if (recs_[i].at >= from && recs_[i].at < to) recs_[i].dead = true;
}
inline bool inBlock(std::uintptr_t p, std::size_t size) {
  auto it = blocks_.upper_bound(p);
  if (it == blocks_.begin()) return false;
  --it;
  return p + size <= it->first + it->second;
}
inline int liveAt(std::uintptr_t p) {
  for (int i = 0; i < nrec_; i++) if (!recs_[i].dead && recs_[i].at == p) return i;
  return -1;
}
template <class T> concept HasKey = requires(const T& t) { t.val; } || requires(const T& t) { t.value; } || requires(const T& t) { t.data; } || requires(const T& t) { t.key; };
template <class F, class T> concept SelfPtr = std::is_pointer_v<std::remove_cvref_t<F>> && std::is_same_v<std::remove_cv_t<std::remove_pointer_t<std::remove_cvref_t<F>>>, T>;
template <class T> concept TreeShape = HasKey<T> && requires(const T& t) { requires SelfPtr<decltype(t.left), T>; requires SelfPtr<decltype(t.right), T>; };
template <class T> concept ListShape = !TreeShape<T> && HasKey<T> && requires(const T& t) { requires SelfPtr<decltype(t.next), T>; };
/** A trie or n-ary node: a field of pointers to its own kind, in an array, a vector or a map. */
template <class T> concept HasKidsField = requires(const T& t) { t.children; } || requires(const T& t) { t.next; } || requires(const T& t) { t.child; } || requires(const T& t) { t.kids; };
template <class T> const auto& kidsOf(const T& t) {
  if constexpr (requires { t.children; }) return t.children;
  else if constexpr (requires { t.next; }) return t.next;
  else if constexpr (requires { t.child; }) return t.child;
  else return t.kids;
}
template <class F, class T> constexpr bool holdsSelf() {
  using U = std::remove_cvref_t<F>;
  if constexpr (std::is_array_v<U>) return SelfPtr<std::remove_extent_t<U>, T>;
  else if constexpr (requires { typename U::mapped_type; }) return SelfPtr<typename U::mapped_type, T>;
  else if constexpr (requires { typename U::value_type; }) return SelfPtr<typename U::value_type, T>;
  else return false;
}
template <class T> constexpr bool trieShape() {
  if constexpr (HasKidsField<T>) return holdsSelf<decltype(kidsOf(std::declval<const T&>())), T>();
  else return false;
}
template <class T> concept TrieShape = !TreeShape<T> && !ListShape<T> && trieShape<T>();
template <class T> concept Shaped = TreeShape<T> || ListShape<T> || TrieShape<T>;
/** Looks like a node but links with something else (a smart pointer, an index): not drawn, and said so. */
template <class T> concept NodeLike = !Shaped<T> && HasKey<T> && (requires(const T& t) { t.next; } || requires(const T& t) { t.left; t.right; });
template <class T> std::string nodeValue(const T& x) {
  using U = std::remove_cvref_t<T>;
  std::string o;
  if constexpr (std::is_same_v<U, bool>) str(o, x ? "true" : "false");
  else if constexpr (std::is_same_v<U, char>) str(o, std::string(1, x));
  else if constexpr (std::is_integral_v<U>) o = intText(x);
  else if constexpr (std::is_floating_point_v<U>) { const double d = static_cast<double>(x); if (std::isnan(d) || std::isinf(d)) str(o, numText(d)); else o = numText(d); }
  else if constexpr (std::is_same_v<U, std::string>) str(o, x.size() <= 8 ? x : x.substr(0, 7) + "...");
  else str(o, "...");
  return o;
}
template <class T> int reg(const T* p);
template <class T> int followNode(const void* p) { return reg(static_cast<const T*>(p)); }
template <class T> void readNode(const void* p, std::string& val, const void* (&link)[2]) {
  if constexpr (!TrieShape<T>) {
    const T& t = *static_cast<const T*>(p);
    if constexpr (requires { t.val; }) val = nodeValue(t.val);
    else if constexpr (requires { t.value; }) val = nodeValue(t.value);
    else if constexpr (requires { t.data; }) val = nodeValue(t.data);
    else val = nodeValue(t.key);
    if constexpr (TreeShape<T>) { link[0] = t.left; link[1] = t.right; }
    else link[0] = t.next;
  }
}
/** Whether a trie node's own data says a word ends at it. */
template <class T> bool endOf(const T& t) {
  if constexpr (requires { static_cast<bool>(t.end); }) return static_cast<bool>(t.end);
  else if constexpr (requires { static_cast<bool>(t.isEnd); }) return static_cast<bool>(t.isEnd);
  else if constexpr (requires { static_cast<bool>(t.is_end); }) return static_cast<bool>(t.is_end);
  else if constexpr (requires { static_cast<bool>(t.isWord); }) return static_cast<bool>(t.isWord);
  else if constexpr (requires { static_cast<bool>(t.is_word); }) return static_cast<bool>(t.is_word);
  else if constexpr (requires { static_cast<bool>(t.isEndOfWord); }) return static_cast<bool>(t.isEndOfWord);
  else if constexpr (requires { static_cast<bool>(t.isLeaf); }) return static_cast<bool>(t.isLeaf);
  else if constexpr (requires { static_cast<bool>(t.terminal); }) return static_cast<bool>(t.terminal);
  else if constexpr (requires { static_cast<bool>(t.ends); }) return static_cast<bool>(t.ends);
  else if constexpr (requires { t.word.empty(); }) return !t.word.empty();
  else return false;
}
template <class K> std::string kidLabel(const K& k) {
  if constexpr (std::is_same_v<K, char>) return std::string(1, k);
  else if constexpr (std::is_integral_v<K>) return intText(k);
  else if constexpr (std::is_same_v<K, std::string>) return k;
  else return "?";
}
/** Writes [label, id] for each child that is a live node, and whether this node ends a word. */
template <class T> void readKids(const void* p, std::string& out, bool& end) {
  if constexpr (TrieShape<T>) {
    const T& t = *static_cast<const T*>(p);
    end = endOf(t);
    const auto& kids = kidsOf(t);
    int i = 0;
    auto put = [&](const std::string& label, const T* child) {
      const int id = reg(child);
      if (id < 0) return;
      if (!out.empty()) out += ',';
      out += '[';
      str(out, label);
      out += ',' + std::to_string(id) + ']';
    };
    if constexpr (requires { typename std::remove_cvref_t<decltype(kids)>::mapped_type; }) {
      for (const auto& e : kids) { if (i++ >= 64) break; put(kidLabel(e.first), e.second); }
    } else {
      for (const auto& c : kids) { if (i >= 64) break; put(std::to_string(i), c); i++; }
    }
  }
}
template <class T> int add(const T* p, int local) {
  if (nrec_ >= HEAP_LIMIT) { nodeCut_ = true; return -1; }
  recs_[nrec_] = Rec{reinterpret_cast<std::uintptr_t>(p), sizeof(T), local, false, TreeShape<T>, &readNode<T>, &followNode<T>, TrieShape<T> ? &readKids<T> : nullptr};
  return nrec_++;
}
/** The id of the node at p, or -1 when it is not one the trace can draw. */
template <class T> int reg(const T* p) {
  if constexpr (Shaped<T>) {
    if (p == nullptr) return -1;
    const std::uintptr_t at = reinterpret_cast<std::uintptr_t>(p);
    const int had = liveAt(at);
    if (had >= 0) return had;
    if (!inBlock(at, sizeof(T))) { hidden_ = true; return -1; }
    return add(p, 0);
  } else return -1;
}
inline int depth_ = 0;
/** A node held by value: a local such as a dummy head lives until its block or call ends. */
template <class T> int regValue(const T& x) {
  const std::uintptr_t at = reinterpret_cast<std::uintptr_t>(&x);
  const int had = liveAt(at);
  if (had >= 0) return had;
  return add(&x, inBlock(at, sizeof(T)) ? 0 : (depth_ < 1 ? 1 : depth_));
}
template <class T> concept PairLike = requires(const T& t) { t.first; t.second; };
template <class T> concept Adapted = requires { typename T::container_type; };
template <class T> constexpr bool mayHold() {
  using U = std::remove_cvref_t<T>;
  if constexpr (std::is_same_v<U, std::string>) return false;
  else if constexpr (std::is_pointer_v<U>) return Shaped<std::remove_cv_t<std::remove_pointer_t<U>>>;
  else if constexpr (PairLike<U>) return mayHold<decltype(std::declval<U>().first)>() || mayHold<decltype(std::declval<U>().second)>();
  else if constexpr (requires { typename U::value_type; }) {
    if constexpr (std::is_same_v<typename U::value_type, U>) return false;
    else return mayHold<typename U::value_type>();
  } else return false;
}
template <class A> const typename A::container_type& adapted(const A& a);
/** Node ids held in a container (a queue, a stack, a vector or a map of node pointers). */
template <class T> void inside(const T& x, int depth, std::vector<int>& out, int& budget) {
  using U = std::remove_cvref_t<T>;
  if constexpr (mayHold<U>()) {
    if (budget-- <= 0) return;
    if constexpr (std::is_pointer_v<U>) { const int id = reg(x); if (id >= 0) out.push_back(id); }
    else if (depth >= 2) return;
    else if constexpr (PairLike<U>) { inside(x.first, depth + 1, out, budget); inside(x.second, depth + 1, out, budget); }
    else if constexpr (Adapted<U> && !requires { x.begin(); }) inside(adapted(x), depth, out, budget);
    else if constexpr (requires { x.begin(); x.end(); }) {
      int k = 0;
      for (const auto& item : x) { if (k++ >= 100) break; inside(item, depth + 1, out, budget); }
    }
  }
}
template <class T> void heapVar(V& r, const T& x) {
  if constexpr (std::is_pointer_v<T>) {
    using P = std::remove_cv_t<std::remove_pointer_t<T>>;
    if constexpr (Shaped<P>) r.ref = reg(static_cast<const P*>(x));
    else if constexpr (NodeLike<P>) { if (x != nullptr) hidden_ = true; }
  } else if constexpr (Shaped<T>) {
    r.ref = regValue(x);
    r.value = &x;
  } else if constexpr (NodeLike<T>) hidden_ = true;
  else if constexpr (mayHold<T>()) {
    int budget = 1000;
    inside(x, 0, r.group, budget);
  }
}
/** May the trace read what p points at? Alive on the heap, or a local node it has already seen. */
template <class T> bool readable(const T* p) {
  const std::uintptr_t at = reinterpret_cast<std::uintptr_t>(p);
  return liveAt(at) >= 0 || inBlock(at, sizeof(T));
}
/** The nodes now and which variables hold them, or "" when the program holds no node. */
inline std::string heap(const std::vector<const V*>& vs) {
  std::string r;
  std::string g;
  for (const V* x : vs) {
    if (x->ref >= 0 && !recs_[x->ref].dead) { if (!r.empty()) r += ','; r += '['; str(r, x->name); r += ',' + std::to_string(x->ref) + ']'; }
    if (!x->group.empty()) {
      if (!g.empty()) g += ',';
      g += '[';
      str(g, x->name);
      g += ",[";
      for (std::size_t k = 0; k < x->group.size(); k++) { if (k > 0) g += ','; g += std::to_string(x->group[k]); }
      g += "]]";
    }
  }
  if (nrec_ == 0) return "";
  std::string all;
  // The table grows while it is walked: following a link registers the node it leads to.
  for (int i = 0; i < nrec_; i++) {
    if (recs_[i].dead) continue;
    if (recs_[i].kids != nullptr) {
      std::string held;
      bool end = false;
      recs_[i].kids(reinterpret_cast<const void*>(recs_[i].at), held, end);
      if (!all.empty()) all += ',';
      all += "{\"id\":" + std::to_string(i) + ",\"val\":\"\",\"kids\":[" + held + "],\"end\":" + (end ? "true" : "false") + "}";
      continue;
    }
    std::string val;
    const void* link[2] = {nullptr, nullptr};
    recs_[i].read(reinterpret_cast<const void*>(recs_[i].at), val, link);
    if (!all.empty()) all += ',';
    all += "{\"id\":" + std::to_string(i) + ",\"val\":" + val;
    const int links = recs_[i].tree ? 2 : 1;
    for (int k = 0; k < links; k++) {
      all += links == 1 ? ",\"next\":" : k == 0 ? ",\"left\":" : ",\"right\":";
      all += link[k] == nullptr ? std::string("null") : std::to_string(recs_[i].follow(link[k]));
    }
    all += '}';
  }
  std::string o = "{\"r\":[" + r + "],\"g\":[" + g + "],\"c\":" + (nodeCut_ ? "true" : "false");
  // The nodes are sent only when they changed.
  if (all != lastNodes_) o += ",\"n\":[" + all + "]";
  lastNodes_ = all;
  return o + "}";
}
inline void addHeap(const std::vector<const V*>& vs) {
  if (!heapFull_) {
    const std::string h = heap(vs);
    if (!h.empty()) {
      heapChars_ += h.size();
      if (heapChars_ > HEAP_BUDGET) heapFull_ = true;
      else steps_ += ",\"h\":" + h;
    }
  }
  if (heapFull_) steps_ += ",\"x\":\"full\"";
  else if (hidden_) steps_ += ",\"x\":\"hidden\"";
}
inline long long cutAt_ = 0;
constexpr long long RUNAWAY = 200000;
inline bool full() {
  if (n_ < CAP && steps_.size() < STEPS_BUDGET) return false;
  if (!cut_) { cut_ = true; cutAt_ = count_; }
  return true;
}
// Each step is sent as soon as it is recorded, so the steps before a crash are not lost with it
// (a C++ fault ends the program on the spot: nothing after it can print). The parts, joined, are
// the list of steps.
inline std::size_t sent_ = 0;
inline void sync() {
  if (mode_ != 1 || steps_.size() == sent_) return;
  std::fflush(stdout);
  std::fputs("\n@@ODYSSEY-PART@@", stdout);
  std::fwrite(steps_.data() + sent_, 1, steps_.size() - sent_, stdout);
  std::fputc('\n', stdout);
  std::fflush(stdout);
  sent_ = steps_.size();
}
inline void out();
template <class T> std::string show(const T& v, int depth = 0);
template <class It> std::string items(It b, It e, std::size_t total, int depth);
/**
 * std::stack, std::queue and std::priority_queue have no iterators, so a trace would show them as
 * nothing. Each keeps its elements in a protected member c; a derived type can name it, which is
 * how the standard lets you read one without copying it. A heap is shown in its own array order.
 */
template <class A> const typename A::container_type& adapted(const A& a) {
  struct Peek : A { static const typename A::container_type& of(const A& x) { return x.*&Peek::c; } };
  return Peek::of(a);
}
template <class T, class C> std::string show(const std::stack<T, C>& v, int depth = 0) { const auto& c = adapted(v); return items(c.begin(), c.end(), c.size(), depth); }
template <class T, class C> std::string show(const std::queue<T, C>& v, int depth = 0) { const auto& c = adapted(v); return items(c.begin(), c.end(), c.size(), depth); }
template <class T, class C, class P> std::string show(const std::priority_queue<T, C, P>& v, int depth = 0) { const auto& c = adapted(v); return items(c.begin(), c.end(), c.size(), depth); }
template <class It> std::string items(It b, It e, std::size_t total, int depth) {
  std::string o = "{\"kind\":\"array\",\"items\":[";
  std::size_t k = 0;
  for (; b != e && k < 20; ++b, ++k) { if (k > 0) o += ','; o += show(*b, depth + 1); }
  o += "],\"more\":" + std::to_string(total > k ? total - k : 0) + "}";
  return o;
}
template <class T> concept HasVal = requires(const T& t) { t.val; };
template <class T> concept HasNext = requires(const T& t) { t.next; };
template <class T> concept HasKids = requires(const T& t) { t.left; t.right; };
template <class T> concept HasChildren = requires(const T& t) { t.children; };
template <class T> concept MapLike = requires(const T& t) { typename T::mapped_type; t.begin(); t.size(); };
template <class T> concept Seq = requires(const T& t) { t.begin(); t.end(); t.size(); };
/** Stands for any one member, to count how many a plain struct has. Only asked about, never run. */
struct AnyMember { template <class M> operator M() const; };
template <class T, class... A> constexpr int memberCount() {
  if constexpr (sizeof...(A) > 6) return 0;
  else if constexpr (requires { T{A{}..., AnyMember{}}; }) return memberCount<T, A..., AnyMember>();
  else return static_cast<int>(sizeof...(A));
}
template <class M> std::string memberText(const M& m) {
  if constexpr (std::is_same_v<M, std::string>) return m.size() > 24 ? m.substr(0, 24) : m;
  else if constexpr (std::is_same_v<M, bool>) return m ? "true" : "false";
  else if constexpr (std::is_same_v<M, char>) return std::string(1, m);
  else if constexpr (std::is_integral_v<M>) return intText(m);
  else if constexpr (std::is_floating_point_v<M>) return numText(static_cast<double>(m));
  else return "...";
}
template <class... M> std::string membersText(const M&... m) {
  std::string o;
  ((o += (o.empty() ? "{" : ", ") + memberText(m)), ...);
  return o + "}";
}
/** A plain struct as what it holds, in order: {Ana, 10}. Empty when its members cannot be read. */
template <class T> std::string members(const T& v) {
  constexpr int n = memberCount<T>();
  if constexpr (n == 1) { const auto& [a] = v; return membersText(a); }
  else if constexpr (n == 2) { const auto& [a, b] = v; return membersText(a, b); }
  else if constexpr (n == 3) { const auto& [a, b, c] = v; return membersText(a, b, c); }
  else if constexpr (n == 4) { const auto& [a, b, c, d] = v; return membersText(a, b, c, d); }
  else if constexpr (n == 5) { const auto& [a, b, c, d, e] = v; return membersText(a, b, c, d, e); }
  else if constexpr (n == 6) { const auto& [a, b, c, d, e, f] = v; return membersText(a, b, c, d, e, f); }
  else return "";
}
template <class T> std::string show(const T& v, int depth) {
  if constexpr (std::is_same_v<T, bool>) return prim(v ? "true" : "false");
  else if constexpr (std::is_same_v<T, char>) { std::string s; str(s, std::string(1, v)); return prim(s); }
  else if constexpr (std::is_integral_v<T>) return prim(intText(v));
  else if constexpr (std::is_floating_point_v<T>) return prim(numText(static_cast<double>(v)));
  else if constexpr (std::is_same_v<T, std::string>) { std::string s; str(s, v); return prim(s); }
  else if constexpr (std::is_same_v<T, std::nullptr_t>) return prim("null");
  else if constexpr (std::is_pointer_v<T>) {
    if (v == nullptr) return prim("null");
    using P = std::remove_cv_t<std::remove_pointer_t<T>>;
    if constexpr (HasVal<P>) {
      if (!readable(static_cast<const P*>(v))) return prim("unreadable pointer");
      if (depth >= 3) return "{\"kind\":\"seen\",\"text\":\"...\"}";
      std::string o = "{\"kind\":\"object\",\"className\":null,\"entries\":[[\"val\"," + show(v->val, depth + 1) + "]";
      if constexpr (HasNext<P>) o += ",[\"next\"," + show(v->next, depth + 1) + "]";
      if constexpr (HasKids<P>) o += ",[\"left\"," + show(v->left, depth + 1) + "],[\"right\"," + show(v->right, depth + 1) + "]";
      if constexpr (HasChildren<P>) o += ",[\"children\"," + show(v->children, depth + 1) + "]";
      return o + "],\"more\":0}";
    } else return prim("pointer");
  }
  else if constexpr (requires { v.first; v.second; }) {
    if (depth >= 3) return "{\"kind\":\"seen\",\"text\":\"...\"}";
    return "{\"kind\":\"array\",\"items\":[" + show(v.first, depth + 1) + "," + show(v.second, depth + 1) + "],\"more\":0}";
  }
  else if constexpr (MapLike<T>) {
    if (depth >= 3) return "{\"kind\":\"seen\",\"text\":\"...\"}";
    std::string o = "{\"kind\":\"object\",\"className\":null,\"entries\":[";
    std::size_t k = 0;
    for (auto it = v.begin(); it != v.end() && k < 20; ++it, ++k) {
      if (k > 0) o += ',';
      std::string key = show(it->first, 3);
      o += "[";
      if constexpr (std::is_same_v<std::remove_cv_t<typename T::key_type>, std::string>) str(o, it->first); else { std::string t; str(t, key); o += t; }
      o += "," + show(it->second, depth + 1) + "]";
    }
    o += "],\"more\":" + std::to_string(v.size() > k ? v.size() - k : 0) + "}";
    return o;
  }
  else if constexpr (Seq<T>) {
    if (depth >= 3) return "{\"kind\":\"seen\",\"text\":\"...\"}";
    return items(v.begin(), v.end(), v.size(), depth);
  }
  else if constexpr (std::is_array_v<T>) return prim("array");
  else if constexpr (HasVal<T>) {
    if (depth >= 3) return "{\"kind\":\"seen\",\"text\":\"...\"}";
    std::string o = "{\"kind\":\"object\",\"className\":null,\"entries\":[[\"val\"," + show(v.val, depth + 1) + "]";
    if constexpr (HasNext<T>) o += ",[\"next\"," + show(v.next, depth + 1) + "]";
    if constexpr (HasKids<T>) o += ",[\"left\"," + show(v.left, depth + 1) + "],[\"right\"," + show(v.right, depth + 1) + "]";
    if constexpr (HasChildren<T>) o += ",[\"children\"," + show(v.children, depth + 1) + "]";
    return o + "],\"more\":0}";
  }
  else if constexpr (std::is_aggregate_v<T> && !std::is_union_v<T>) {
    const std::string held = members(v);
    return prim(held.empty() ? "value" : held);
  }
  else return prim("value");
}
template <class T> V v(const char* name, const T& x) {
  V r{name, std::string()};
  if (mode_ == 1 && n_ < CAP) { heapVar(r, x); r.json = show(x); }
  return r;
}
inline std::vector<std::string> names_{"solve"};
inline void tick() { count_++; }
inline void mark(const char* kind, int line, const char* params = nullptr) {
  if (mode_ != 1 || full()) return;
  if (n_ > 0) steps_ += ',';
  n_++;
  steps_ += "{\"l\":" + std::to_string(line) + ",\"k\":\"";
  steps_ += kind;
  steps_ += "\",\"f\":";
  str(steps_, names_.back());
  steps_ += ",\"d\":" + std::to_string(depth_) + ",\"v\":[]";
  if (params != nullptr) steps_ += std::string(",\"p\":") + params;
  addHeap({});
  steps_ += '}';
  sync();
}
/** One of the learner's calls. The destructor runs on every way out, so the depth stays true. */
struct Frame {
  int end_;
  Frame(const char* name, int line, int end, const char* params) : end_(end) { names_.push_back(name); depth_++; mark("call", line, params); }
  ~Frame() {
    // The call's own locals are gone by now.
    for (int i = 0; i < nrec_; i++) if (recs_[i].local >= depth_) recs_[i].dead = true;
    mark("return", end_);
    depth_--;
    if (names_.size() > 1) names_.pop_back();
  }
};
/** Kept outside the tracked memory: a deleted node's place, used again here, must not look alive. */
using Kept = std::basic_string<char, std::char_traits<char>, Malloc<char>>;
inline std::map<Kept, Kept, std::less<Kept>, Malloc<std::pair<const Kept, Kept>>> lastVars_;
inline void step(int line, std::initializer_list<V> vs) {
  count_++;
  if (mode_ != 1) return;
  if (full()) {
    // Long after the record is full the run is ended: an endless loop would otherwise only time out, and show nothing.
    if (count_ - cutAt_ > RUNAWAY) { out(); std::exit(0); }
    return;
  }
  if (n_ > 0) steps_ += ',';
  n_++;
  steps_ += "{\"l\":" + std::to_string(line) + ",\"k\":\"line\",\"f\":";
  str(steps_, names_.back());
  steps_ += ",\"d\":" + std::to_string(depth_ < 1 ? 1 : depth_) + ",\"v\":[";
  bool first = true;
  for (const V& x : vs) { if (!first) steps_ += ','; first = false; steps_ += '['; 
    str(steps_, x.name);
    // A variable that still holds what it held is written by name alone, so a big input is not repeated at every step.
    Kept& last = lastVars_[Kept(x.name)];
    if (last.compare(0, Kept::npos, x.json.data(), x.json.size()) != 0) { steps_ += ',' + x.json; last.assign(x.json.data(), x.json.size()); }
    steps_ += ']';
  }
  steps_ += ']';
  // A local node of this call that is no longer in scope is gone.
  for (int i = 0; i < nrec_; i++) {
    if (recs_[i].local != (depth_ < 1 ? 1 : depth_)) continue;
    bool seen = false;
    for (const V& x : vs) if (reinterpret_cast<std::uintptr_t>(x.value) == recs_[i].at) seen = true;
    if (!seen) recs_[i].dead = true;
  }
  std::vector<const V*> held;
  for (const V& x : vs) held.push_back(&x);
  addHeap(held);
  steps_ += '}';
  sync();
}
inline void out() {
  std::fflush(stdout);
  std::printf("\n@@ODYSSEY-TRACE@@\n");
  if (mode_ == 1) std::printf("{\"steps\":[],\"parts\":true,\"cut\":%s}\n", cut_ ? "true" : "false");
  std::printf("@@ODYSSEY-STEPS@@ %lld\n", count_);
  std::fflush(stdout);
  mode_ = 0;
}
}
void* operator new(std::size_t n) {
  void* p = std::malloc(n == 0 ? 1 : n);
  if (p == nullptr) std::abort();
  if (ody::mode_ == 1) ody::blocks_[reinterpret_cast<std::uintptr_t>(p)] = n;
  return p;
}
void* operator new[](std::size_t n) { return ::operator new(n); }
void operator delete(void* p) noexcept {
  if (p != nullptr && ody::mode_ == 1) ody::freed(p);
  std::free(p);
}
void operator delete[](void* p) noexcept { ::operator delete(p); }
void operator delete(void* p, std::size_t) noexcept { ::operator delete(p); }
void operator delete[](void* p, std::size_t) noexcept { ::operator delete(p); }
`;

/** Java's `Ody.java`, with a branch per type the harness generated so a node shows its fields. */
export function javaOdy(types: ReadonlyArray<{ readonly name: string; readonly fields: ReadonlyArray<string>; readonly links: ReadonlyArray<string> }>): string {
  const branches = types
    .map((t) => {
      const names = t.fields.map((f) => `"${f}"`).join(', ');
      const vals = t.fields.map((f) => `((${t.name}) v).${f}`).join(', ');
      return `        if (v instanceof ${t.name}) { entries(b, "${t.name}", new String[] { ${names} }, new Object[] { ${vals} }, depth, seen); return true; }`;
    })
    .join('\n');
  const method = `    static boolean showGenerated(StringBuilder b, Object v, int depth, IdentityHashMap<Object, Boolean> seen) {
${branches}
        return false;
    }`;
  const linked = types
    .map((t) => {
      const value = ['val', 'value', 'data', 'key'].find((k) => t.fields.includes(k));
      const links = t.links.includes('left') && t.links.includes('right') ? ['left', 'right'] : t.links.includes('next') ? ['next'] : null;
      if (value === undefined || links === null) return '';
      return `        if (v instanceof ${t.name}) { ${t.name} x = (${t.name}) v; return new Object[] { ${[value, ...links].map((f) => `x.${f}`).join(', ')} }; }\n`;
    })
    .join('');
  const node = `    static Object[] generatedNode(Object v) {\n${linked}        return null;\n    }`;
  return JAVA_ODY.replace('    // ODY_GENERATED_SHOW', () => `${method}\n${node}`);
}
