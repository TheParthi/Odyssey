// Planted bug: deny-listed keys are matched case-sensitively, so "Authorization" slips through.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-143 Redact log fields: deny-listed keys (any case) become [REDACTED]; e-mail addresses and card numbers in strings are masked. */
public final class Solution {
  private final Set<String> deny = new HashSet<>();
  private long redactions;

  private static boolean isSpace(char c) {
    return Character.isWhitespace(c) || Character.isSpaceChar(c) || c == '﻿';
  }

  /** local@domain.tld: one '@', no whitespace, and a dot inside the domain with text on both sides */
  private static boolean isEmail(String v) {
    int at = v.indexOf('@');
    if (at <= 0 || v.indexOf('@', at + 1) >= 0) return false;
    for (int i = 0; i < v.length(); i++) if (isSpace(v.charAt(i))) return false;
    String domain = v.substring(at + 1);
    int dot = domain.lastIndexOf('.');
    return dot > 0 && dot < domain.length() - 1;
  }

  private static boolean isCard(String v) {
    if (v.length() < 13 || v.length() > 19) return false;
    for (int i = 0; i < v.length(); i++) if (v.charAt(i) < '0' || v.charAt(i) > '9') return false;
    return true;
  }

  private Object walk(Object v) {
    if (v instanceof List) {
      List<Object> out = new ArrayList<>();
      for (Object x : (List<?>) v) out.add(walk(x));
      return out;
    }
    if (v instanceof Map) {
      Map<String, Object> out = new LinkedHashMap<>();
      for (Map.Entry<String, Object> e : Json.map(v).entrySet()) {
        if (deny.contains(e.getKey())) {
          out.put(e.getKey(), "[REDACTED]");
          redactions++;
        } else out.put(e.getKey(), walk(e.getValue()));
      }
      return out;
    }
    if (!(v instanceof String)) return v;
    String s = (String) v;
    if (isEmail(s)) {
      redactions++;
      return "***@" + s.substring(s.indexOf('@') + 1);
    }
    if (isCard(s)) {
      redactions++;
      StringBuilder b = new StringBuilder();
      for (int i = 0; i < s.length() - 4; i++) b.append('*');
      return b.append(s.substring(s.length() - 4)).toString();
    }
    return s;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object record = in.get("record");
    if (!(record instanceof Map)) throw new IllegalArgumentException("A log record must be an object");
    Solution r = new Solution();
    for (Object k : Json.list(in.get("denyKeys"))) r.deny.add(Json.str(k).toLowerCase());
    Object cleaned = r.walk(record);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("record", cleaned);
    out.put("redactions", r.redactions);
    return out;
  }
}
