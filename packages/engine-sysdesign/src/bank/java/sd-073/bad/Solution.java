// Planted bug: the recovered block is OR-ed instead of XOR-ed with the surviving blocks.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-073 XOR parity recovery: parity XOR every surviving block leaves the one missing block. */
public final class Solution {
  static boolean isByte(Object x) {
    if (!(x instanceof Number)) return false;
    double d = ((Number) x).doubleValue();
    return d == Math.rint(d) && d >= 0 && d <= 255;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> blocks = Json.list(in.get("blocks"));
    List<Object> parity = Json.list(in.get("parity"));
    int missing = 0;
    for (Object b : blocks) if (b == null) missing++;
    if (missing != 1) throw new IllegalArgumentException("XOR parity can rebuild exactly one missing block; " + missing + " are missing");
    int len = parity.size();
    List<Object> all = new ArrayList<>(blocks);
    all.add(parity);
    for (Object b : all) {
      if (b == null) continue;
      List<Object> bytes = Json.list(b);
      boolean ok = bytes.size() == len;
      for (Object x : bytes) ok = ok && isByte(x);
      if (!ok) throw new IllegalArgumentException("Blocks must be byte arrays of equal length");
    }
    long[] out = new long[len];
    for (int j = 0; j < len; j++) out[j] = Json.lng(parity.get(j));
    for (Object b : blocks) {
      if (b == null) continue;
      List<Object> bytes = Json.list(b);
      for (int j = 0; j < len; j++) out[j] |= Json.lng(bytes.get(j));
    }
    List<Object> result = new ArrayList<>();
    for (long x : out) result.add(x);
    return result;
  }
}
