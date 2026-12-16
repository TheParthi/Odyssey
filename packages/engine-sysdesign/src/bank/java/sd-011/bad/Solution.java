// Planted bug: the carry out of bit 15 is dropped instead of added back in.
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-011 Internet checksum: big-endian 16-bit words, end-around carry, ones' complement. */
public final class Solution {
  public static Object solve(Object input) {
    List<Object> raw = Json.list(Json.map(input).get("bytes"));
    int[] bytes = new int[raw.size()];
    for (int i = 0; i < bytes.length; i++) {
      double b = Json.num(raw.get(i));
      if (b != Math.rint(b) || b < 0 || b > 255) throw new IllegalArgumentException("Every byte must be a whole number from 0 to 255");
      bytes[i] = (int) b;
    }
    int sum = 0;
    for (int i = 0; i < bytes.length; i += 2) {
      int word = (bytes[i] << 8) | (i + 1 < bytes.length ? bytes[i + 1] : 0);
      sum += word;
      sum = sum & 0xffff;
    }
    int checksum = ~sum & 0xffff;
    String hex = Integer.toHexString(checksum);
    while (hex.length() < 4) hex = "0" + hex;
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("checksum", (long) checksum);
    out.put("hex", hex);
    return out;
  }
}
