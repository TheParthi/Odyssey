import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Odyssey's small JSON reader and writer for the scenario harness (provided; you do not edit it).
 * Values become: Map (object), List (array), String, Long (whole number), Double, Boolean, or null.
 */
public final class Json {
  private final String s;
  private int i;

  private Json(String s) {
    this.s = s;
  }

  public static Object parse(String text) {
    Json p = new Json(text);
    p.space();
    Object v = p.value();
    p.space();
    if (p.i != p.s.length()) throw new IllegalArgumentException("Unexpected text after JSON at " + p.i);
    return v;
  }

  private void space() {
    while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
  }

  private char peek() {
    if (i >= s.length()) throw new IllegalArgumentException("JSON ended early");
    return s.charAt(i);
  }

  private Object value() {
    char c = peek();
    if (c == '{') return object();
    if (c == '[') return array();
    if (c == '"') return string();
    if (s.startsWith("true", i)) { i += 4; return Boolean.TRUE; }
    if (s.startsWith("false", i)) { i += 5; return Boolean.FALSE; }
    if (s.startsWith("null", i)) { i += 4; return null; }
    return number();
  }

  private Map<String, Object> object() {
    Map<String, Object> m = new LinkedHashMap<>();
    i++;
    space();
    if (peek() == '}') { i++; return m; }
    while (true) {
      space();
      String k = string();
      space();
      if (peek() != ':') throw new IllegalArgumentException("Expected : at " + i);
      i++;
      space();
      m.put(k, value());
      space();
      char c = peek();
      i++;
      if (c == '}') return m;
      if (c != ',') throw new IllegalArgumentException("Expected , or } at " + (i - 1));
    }
  }

  private List<Object> array() {
    List<Object> a = new ArrayList<>();
    i++;
    space();
    if (peek() == ']') { i++; return a; }
    while (true) {
      space();
      a.add(value());
      space();
      char c = peek();
      i++;
      if (c == ']') return a;
      if (c != ',') throw new IllegalArgumentException("Expected , or ] at " + (i - 1));
    }
  }

  private String string() {
    if (peek() != '"') throw new IllegalArgumentException("Expected a string at " + i);
    i++;
    StringBuilder b = new StringBuilder();
    while (true) {
      char c = peek();
      i++;
      if (c == '"') return b.toString();
      if (c != '\\') { b.append(c); continue; }
      char e = peek();
      i++;
      switch (e) {
        case 'n': b.append('\n'); break;
        case 't': b.append('\t'); break;
        case 'r': b.append('\r'); break;
        case 'b': b.append('\b'); break;
        case 'f': b.append('\f'); break;
        case 'u': b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; break;
        default: b.append(e);
      }
    }
  }

  private Object number() {
    int start = i;
    if (peek() == '-') i++;
    boolean whole = true;
    while (i < s.length()) {
      char c = s.charAt(i);
      if (c >= '0' && c <= '9') { i++; continue; }
      if (c == '.' || c == 'e' || c == 'E' || c == '+' || c == '-') { whole = false; i++; continue; }
      break;
    }
    String t = s.substring(start, i);
    if (t.isEmpty() || t.equals("-")) throw new IllegalArgumentException("Unexpected character at " + start);
    return whole ? (Object) Long.valueOf(Long.parseLong(t)) : (Object) Double.valueOf(Double.parseDouble(t));
  }

  /** The text as a JSON string literal. */
  public static String quote(String text) {
    StringBuilder b = new StringBuilder("\"");
    for (int k = 0; k < text.length(); k++) {
      char c = text.charAt(k);
      if (c == '"' || c == '\\') b.append('\\').append(c);
      else if (c == '\n') b.append("\\n");
      else if (c == '\r') b.append("\\r");
      else if (c == '\t') b.append("\\t");
      else if (c < 0x20 || c > 0x7e) {
        // Non-ASCII is escaped, so a judged line survives any console encoding (JSON.parse restores it).
        String h = Integer.toHexString(c);
        b.append("\\u");
        for (int z = h.length(); z < 4; z++) b.append('0');
        b.append(h);
      } else b.append(c);
    }
    return b.append('"').toString();
  }
}
