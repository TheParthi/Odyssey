// Planted bug: sizes count characters, not UTF-8 bytes.
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-062 Dictionary encoding: distinct values get codes in first-seen order; codes are 1, 2 or 4 bytes wide. */
public final class Solution {
  static long utf8(String s) {
    return s.length();
  }

  public static Object solve(Object input) {
    List<Object> values = Json.list(Json.map(input).get("values"));
    Map<String, Long> index = new HashMap<>();
    List<Object> dictionary = new ArrayList<>();
    List<Object> codes = new ArrayList<>();
    long rawBytes = 0;
    long dictBytes = 0;
    for (Object o : values) {
      String v = Json.str(o);
      rawBytes += utf8(v);
      Long code = index.get(v);
      if (code == null) {
        code = (long) dictionary.size();
        index.put(v, code);
        dictionary.add(v);
        dictBytes += utf8(v);
      }
      codes.add(code);
    }
    long width = dictionary.size() <= 256 ? 1 : dictionary.size() <= 65536 ? 2 : 4;
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("dictionary", dictionary);
    out.put("codes", codes);
    out.put("codeWidth", width);
    out.put("rawBytes", rawBytes);
    out.put("encodedBytes", dictBytes + codes.size() * width);
    return out;
  }
}
