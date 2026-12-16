import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Account {
  final String name;
  private long cash;
  private long heldCash = 0;
  private final Map<String, Long> shares = new LinkedHashMap<>();
  private final Map<String, Long> heldShares = new LinkedHashMap<>();

  Account(String name, long cash, Map<String, Long> holdings) {
    this.name = name;
    this.cash = cash;
    shares.putAll(holdings);
  }

  private static long get(Map<String, Long> m, String key) {
    Long v = m.get(key);
    return v == null ? 0 : v;
  }

  long availableCash() {
    return cash - heldCash;
  }

  long availableShares(String symbol) {
    return get(shares, symbol) - get(heldShares, symbol);
  }

  // Funds and shares are held when an order is accepted, so a resting order can always settle.
  void hold(long cash, String symbol, long qty) {
    heldCash += cash;
    heldShares.put(symbol, get(heldShares, symbol) + qty);
  }

  void settle(String symbol, long cashDelta, long sharesDelta, long releaseCash, long releaseShares) {
    cash += cashDelta;
    shares.put(symbol, get(shares, symbol) + sharesDelta);
    hold(-releaseCash, symbol, -releaseShares);
  }

  /** Like JS localeCompare for plain symbols: letters ignore case first, then lower case comes first. */
  private static int localeOrder(String a, String b) {
    int c = a.compareToIgnoreCase(b);
    return c != 0 ? c : b.compareTo(a);
  }

  String summary() {
    List<String> symbols = new ArrayList<>();
    for (Map.Entry<String, Long> e : shares.entrySet()) if (e.getValue() > 0) symbols.add(e.getKey());
    symbols.sort(Account::localeOrder);
    List<String> pos = new ArrayList<>();
    for (String s : symbols) pos.add(s + " " + get(shares, s) + " (held " + get(heldShares, s) + ")");
    return name + ": cash " + cash + " (held " + heldCash + "); " + (pos.isEmpty() ? "no shares" : String.join(", ", pos));
  }
}
