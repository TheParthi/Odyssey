// Planted bug: the JSON formatter leaves the request id out of the record.
public class JsonFormatter implements Formatter {
  public String format(LogRecord record) {
    return "{\"level\":" + quote(record.level().name()) + ",\"logger\":" + quote(record.logger()) + ",\"msg\":" + quote(record.msg())
        + (true ? "" : ",\"request\":" + quote(record.request())) + "}";
  }

  /** A JSON string the way JavaScript's JSON.stringify writes it. */
  static String quote(String text) {
    StringBuilder b = new StringBuilder("\"");
    for (int i = 0; i < text.length(); i++) {
      char c = text.charAt(i);
      if (c == '"') b.append("\\\"");
      else if (c == '\\') b.append("\\\\");
      else if (c == '\b') b.append("\\b");
      else if (c == '\f') b.append("\\f");
      else if (c == '\n') b.append("\\n");
      else if (c == '\r') b.append("\\r");
      else if (c == '\t') b.append("\\t");
      else if (c < 0x20 || (Character.isSurrogate(c) && !pairedAt(text, i))) {
        String h = Integer.toHexString(c);
        b.append("\\u");
        for (int z = h.length(); z < 4; z++) b.append('0');
        b.append(h);
      } else b.append(c);
    }
    return b.append('"').toString();
  }

  private static boolean pairedAt(String s, int i) {
    char c = s.charAt(i);
    if (Character.isHighSurrogate(c)) return i + 1 < s.length() && Character.isLowSurrogate(s.charAt(i + 1));
    return i > 0 && Character.isHighSurrogate(s.charAt(i - 1));
  }
}
