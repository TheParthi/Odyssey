// Planted bug: the continuation bit is set on the last byte instead of the earlier ones.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-028 Protobuf varint: 7 bits per byte, lowest group first, top bit set when more bytes follow. */
public final class Solution {
  static List<Integer> encode(Object raw) {
    double value = Json.num(raw);
    if (value != Math.rint(value) || Math.abs(value) > 9007199254740991.0 || value < 0) throw new IllegalArgumentException(Json.write(raw) + " is not an unsigned safe integer");
    long rest = (long) value;
    List<Integer> bytes = new ArrayList<>();
    do {
      int low7 = (int) (rest % 128);
      rest = rest / 128;
      bytes.add(rest == 0 ? low7 + 128 : low7);
    } while (rest > 0);
    return bytes;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> out = new ArrayList<>();
    for (Object v : Json.list(in.get("values"))) {
      StringBuilder hex = new StringBuilder();
      for (int b : encode(v)) {
        if (hex.length() > 0) hex.append(' ');
        String h = Integer.toHexString(b);
        if (h.length() < 2) hex.append('0');
        hex.append(h);
      }
      out.add(hex.toString());
    }
    return out;
  }
}
