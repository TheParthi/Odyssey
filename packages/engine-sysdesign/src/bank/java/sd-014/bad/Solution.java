// Planted bug: the first matching route wins instead of the longest prefix.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-014 Longest-prefix match: each address goes to the most specific route that contains it. */
public final class Solution {
  static long toNumber(String ip) {
    String[] parts = ip.split("\\.", -1);
    boolean ok = parts.length == 4;
    long n = 0;
    for (int i = 0; ok && i < 4; i++) {
      String p = parts[i];
      if (p.isEmpty() || p.length() > 3) ok = false;
      for (int k = 0; ok && k < p.length(); k++) if (p.charAt(k) < '0' || p.charAt(k) > '9') ok = false;
      if (ok) {
        long v = Long.parseLong(p);
        if (v > 255) ok = false;
        n = n * 256 + v;
      }
    }
    if (!ok) throw new IllegalArgumentException("Not an IPv4 address: " + ip);
    return n;
  }

  static long maskOf(int len) {
    return len == 0 ? 0 : (0xffffffffL << (32 - len)) & 0xffffffffL;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<String> prefixes = new ArrayList<>();
    List<String> hops = new ArrayList<>();
    List<long[]> table = new ArrayList<>(); // network, len, mask
    for (Object o : Json.list(in.get("routes"))) {
      Map<String, Object> r = Json.map(o);
      String prefix = Json.str(r.get("prefix"));
      String[] split = prefix.split("/", -1);
      String lenText = split.length > 1 ? split[1].trim() : null;
      boolean digits = lenText != null && lenText.length() <= 3;
      for (int k = 0; digits && k < lenText.length(); k++) if (lenText.charAt(k) < '0' || lenText.charAt(k) > '9') digits = false;
      int len = digits ? (lenText.isEmpty() ? 0 : Integer.parseInt(lenText)) : -1;
      if (len < 0 || len > 32) throw new IllegalArgumentException("Bad prefix length in " + prefix);
      long network = toNumber(split[0]);
      if ((network & maskOf(len)) != network) throw new IllegalArgumentException(prefix + " has host bits set; the network is " + split[0] + " masked to /" + len);
      prefixes.add(prefix);
      hops.add(Json.str(r.get("nextHop")));
      table.add(new long[] {network, len, maskOf(len)});
    }
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("addresses"))) {
      String address = Json.str(o);
      long a = toNumber(address);
      int best = -1;
      for (int i = 0; i < table.size(); i++) {
        long[] r = table.get(i);
        if ((a & r[2]) == r[0] && best < 0) best = i;
      }
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("address", address);
      m.put("route", best < 0 ? null : prefixes.get(best));
      m.put("nextHop", best < 0 ? null : hops.get(best));
      out.add(m);
    }
    return out;
  }
}
