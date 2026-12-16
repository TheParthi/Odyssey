// Planted bug: the request method is not upper-cased, so lower-case methods never match.
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

/** sd-024 Gateway routes: match templates by segment, 405 with Allow for a wrong method, most literal segments wins. */
public final class Solution {
  static List<String> segments(String p) {
    int q = p.indexOf('?');
    String path = q < 0 ? p : p.substring(0, q);
    List<String> out = new ArrayList<>();
    for (String s : path.split("/", -1)) if (!s.isEmpty()) out.add(s);
    return out;
  }

  /** decodeURIComponent: %XX escapes are UTF-8 bytes; '+' stays '+'. */
  static String decode(String s) {
    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '%' && i + 2 < s.length() && hex(s.charAt(i + 1)) >= 0 && hex(s.charAt(i + 2)) >= 0) {
        bytes.write(hex(s.charAt(i + 1)) * 16 + hex(s.charAt(i + 2)));
        i += 2;
      } else if (c == '%') {
        throw new IllegalArgumentException("URI malformed");
      } else {
        byte[] b = String.valueOf(c).getBytes(StandardCharsets.UTF_8);
        bytes.write(b, 0, b.length);
      }
    }
    return new String(bytes.toByteArray(), StandardCharsets.UTF_8);
  }

  static int hex(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
  }

  /** Params (in order) and the literal count, or null when the template does not fit. */
  static Object[] match(String template, String path) {
    List<String> t = segments(template);
    List<String> p = segments(path);
    if (t.size() != p.size()) return null;
    Map<String, Object> params = new LinkedHashMap<>();
    long literals = 0;
    for (int i = 0; i < t.size(); i++) {
      String ts = t.get(i);
      String ps = p.get(i);
      if (ts.startsWith("{") && ts.endsWith("}") && ts.length() >= 2) params.put(ts.substring(1, ts.length() - 1), decode(ps));
      else if (ts.equals(ps)) literals++;
      else return null;
    }
    return new Object[] {params, literals};
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> request = Json.map(in.get("request"));
    String method = Json.str(request.get("method"));
    String path = Json.str(request.get("path"));
    List<Object[]> shapes = new ArrayList<>(); // method, template, params, literals
    for (Object o : Json.list(in.get("routes"))) {
      Map<String, Object> r = Json.map(o);
      String template = Json.str(r.get("template"));
      Object[] m = match(template, path);
      if (m != null) shapes.add(new Object[] {Json.str(r.get("method")), template, m[0], m[1]});
    }
    Map<String, Object> out = new LinkedHashMap<>();
    if (shapes.isEmpty()) {
      out.put("status", 404L);
      return out;
    }
    List<Object[]> same = new ArrayList<>();
    for (Object[] x : shapes) if (((String) x[0]).toUpperCase().equals(method)) same.add(x);
    if (same.isEmpty()) {
      TreeSet<String> allow = new TreeSet<>();
      for (Object[] x : shapes) allow.add(((String) x[0]).toUpperCase());
      out.put("status", 405L);
      out.put("allow", new ArrayList<Object>(allow));
      return out;
    }
    same.sort((a, b) -> Long.compare((Long) b[3], (Long) a[3]));
    Object[] best = same.get(0);
    if (same.size() > 1 && ((Long) same.get(1)[3]).longValue() == ((Long) best[3]).longValue()) throw new IllegalArgumentException("Ambiguous routes: " + best[1] + " and " + same.get(1)[1]);
    out.put("status", 200L);
    out.put("template", best[1]);
    out.put("params", best[2]);
    return out;
  }
}
