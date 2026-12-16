import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * One typed line, read into its parts: park plate=KA-01 size=M
 * A value can be a word, a number, "text with spaces", a list [a, b] or a group {name: value}.
 */
public final class Command {
  public final String op;
  private final Map<String, Object> fields;

  private Command(String op, Map<String, Object> fields) {
    this.op = op;
    this.fields = fields;
  }

  /** A group {name: value}, read the same way as a command. */
  @SuppressWarnings("unchecked")
  public Command(Object group) {
    if (!(group instanceof Map)) throw new IllegalArgumentException("Expected a group like {name: value}");
    this.fields = (Map<String, Object>) group;
    this.op = "";
  }

  /** Reads one typed line. */
  public static Command read(String line) {
    Reader r = new Reader(line);
    String op = r.word("");
    Map<String, Object> fields = new LinkedHashMap<>();
    while (r.more()) {
      String name = r.word("=");
      r.expect('=');
      fields.put(name, r.value(""));
    }
    return new Command(op, fields);
  }

  public boolean has(String name) { return fields.get(name) != null; }
  public Object raw(String name) { return fields.get(name); }
  public String str(String name) { return String.valueOf(need(name)); }
  public boolean bool(String name) { return Boolean.TRUE.equals(need(name)); }
  public boolean isWhole(String name) { return need(name) instanceof Long; }
  public long num(String name) { return number(name).longValue(); }
  public double dbl(String name) { return number(name).doubleValue(); }
  public Command obj(String name) { return new Command(need(name)); }

  @SuppressWarnings("unchecked")
  public List<Object> list(String name) {
    Object v = need(name);
    if (!(v instanceof List)) throw new IllegalArgumentException(name + " must be a list like [a, b]");
    return (List<Object>) v;
  }

  public List<String> strings(String name) {
    List<String> all = new ArrayList<>();
    for (Object x : list(name)) all.add(String.valueOf(x));
    return all;
  }

  public List<Long> nums(String name) {
    List<Long> all = new ArrayList<>();
    for (Object x : list(name)) {
      if (!(x instanceof Number)) throw new IllegalArgumentException(name + " must be a list of numbers");
      all.add(((Number) x).longValue());
    }
    return all;
  }

  private Number number(String name) {
    Object v = need(name);
    if (!(v instanceof Number)) throw new IllegalArgumentException(name + " must be a number");
    return (Number) v;
  }

  private Object need(String name) {
    Object v = fields.get(name);
    if (v == null) throw new IllegalArgumentException("Type a value for " + name + ", like " + name + "=...");
    return v;
  }

  /** Walks along the line one character at a time. */
  private static final class Reader {
    private final String text;
    private int at = 0;

    Reader(String text) { this.text = text; }

    boolean more() {
      while (at < text.length() && Character.isWhitespace(text.charAt(at))) at++;
      return at < text.length();
    }

    private boolean next(char c) {
      if (!more() || text.charAt(at) != c) return false;
      at++;
      return true;
    }

    void expect(char c) {
      if (!next(c)) throw new IllegalArgumentException("Expected " + c + " in: " + text);
    }

    /** Everything up to a space or one of the stop characters, or a quoted text. */
    String word(String stops) {
      if (next('"')) return quoted();
      int from = at;
      while (at < text.length() && !Character.isWhitespace(text.charAt(at)) && stops.indexOf(text.charAt(at)) < 0) at++;
      return text.substring(from, at);
    }

    private String quoted() {
      StringBuilder b = new StringBuilder();
      while (at < text.length() && text.charAt(at) != '"') {
        char c = text.charAt(at++);
        if (c == '\\' && at < text.length()) {
          c = text.charAt(at++);
          if (c == 'n') c = '\n';
        }
        b.append(c);
      }
      if (at >= text.length()) throw new IllegalArgumentException("A closing \" is missing in: " + text);
      at++;
      return b.toString();
    }

    Object value(String stops) {
      if (next('[')) {
        List<Object> all = new ArrayList<>();
        while (!next(']')) {
          all.add(value(",]"));
          if (!next(',')) { expect(']'); break; }
        }
        return all;
      }
      if (next('{')) {
        Map<String, Object> all = new LinkedHashMap<>();
        while (!next('}')) {
          more();
          String name = word(":}");
          expect(':');
          all.put(name, value(",}"));
          if (!next(',')) { expect('}'); break; }
        }
        return all;
      }
      boolean isText = more() && text.charAt(at) == '"';
      String w = word(stops);
      if (isText) return w;
      if (w.isEmpty()) throw new IllegalArgumentException("A value is missing in: " + text);
      if (w.equals("true")) return true;
      if (w.equals("false")) return false;
      if (w.equals("null")) return null;
      if (w.matches("-?[0-9]{1,18}")) return Long.parseLong(w);
      if (w.matches("-?[0-9]+(\\.[0-9]+)?([eE][-+]?[0-9]+)?")) return Double.parseDouble(w);
      return w;
    }
  }
}
