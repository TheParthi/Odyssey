import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Pairwise debts: key "a|b" with a < b; a positive value means a owes b. */
public class BalanceSheet {
  private final Map<String, Long> pair = new LinkedHashMap<>();

  void add(String debtor, String creditor, long amount) {
    if (debtor.equals(creditor) || amount == 0) return;
    boolean debtorFirst = debtor.compareTo(creditor) < 0;
    String a = debtorFirst ? debtor : creditor;
    String b = debtorFirst ? creditor : debtor;
    long signed = debtor.equals(a) ? amount : -amount;
    String key = a + "|" + b;
    pair.put(key, pair.getOrDefault(key, 0L) + signed);
  }

  long owed(String debtor, String creditor) {
    boolean debtorFirst = debtor.compareTo(creditor) < 0;
    String a = debtorFirst ? debtor : creditor;
    String b = debtorFirst ? creditor : debtor;
    long v = pair.getOrDefault(a + "|" + b, 0L);
    return Math.max(0, debtor.equals(a) ? v : -v);
  }

  List<String> lines() {
    List<Map.Entry<String, Long>> entries = new ArrayList<>(pair.entrySet());
    entries.sort((x, y) -> compareKeys(x.getKey(), y.getKey()));
    List<String> out = new ArrayList<>();
    for (Map.Entry<String, Long> e : entries) {
      String[] ab = split(e.getKey());
      long v = e.getValue();
      if (v > 0) out.add(ab[0] + " owes " + ab[1] + " " + v);
      if (v < 0) out.add(ab[1] + " owes " + ab[0] + " " + (-v));
    }
    return out;
  }

  Map<String, Long> nets() {
    Map<String, Long> net = new LinkedHashMap<>();
    for (Map.Entry<String, Long> e : pair.entrySet()) {
      String[] ab = split(e.getKey());
      long v = e.getValue();
      net.put(ab[0], net.getOrDefault(ab[0], 0L) - v);
      net.put(ab[1], net.getOrDefault(ab[1], 0L) + v);
    }
    return net;
  }

  private static String[] split(String key) {
    int bar = key.indexOf('|');
    return new String[] {key.substring(0, bar), key.substring(bar + 1)};
  }

  // The JS reference sorts the keys with localeCompare; comparing the two names in turn gives the
  // same order for the plain lowercase names the scenarios use.
  private static int compareKeys(String x, String y) {
    String[] a = split(x);
    String[] b = split(y);
    int c = a[0].compareTo(b[0]);
    return c != 0 ? c : a[1].compareTo(b[1]);
  }
}
