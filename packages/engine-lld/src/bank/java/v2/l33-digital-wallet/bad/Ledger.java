// Planted bug: the monthly total counts every transfer ever made, so the limit never resets in a new month.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Double-entry, append-only. Balances are derived from entries; nothing is edited in place. */
public class Ledger {
  private final List<Transaction> txns = new ArrayList<>();
  private final Map<String, Long> balances = new HashMap<>();

  public void post(Transaction tx) {
    long sum = 0;
    for (Leg l : tx.legs) sum += l.delta;
    if (sum != 0) throw new IllegalArgumentException("Unbalanced transaction " + tx.id);
    for (Leg l : tx.legs) balances.put(l.account, balance(l.account) + l.delta);
    txns.add(tx);
  }

  public long balance(String account) {
    Long b = balances.get(account);
    return b == null ? 0 : b;
  }

  /** The first transaction with this id, or null. */
  public Transaction find(String id) {
    for (Transaction x : txns) if (x.id.equals(id)) return x;
    return null;
  }

  public List<Entry> entries(String account) {
    List<Entry> out = new ArrayList<>();
    for (Transaction x : txns) {
      boolean touches = false;
      for (Leg l : x.legs) if (l.account.equals(account)) touches = true;
      if (touches) out.add(new Entry(x.id, x.amountFor(account)));
    }
    return out;
  }

  public long sentOn(String account, long day) {
    long s = 0;
    for (Transaction x : txns) if (x.kind == Transaction.Kind.TRANSFER && x.day != null && x.day == day) s += Math.max(0, -x.amountFor(account));
    return s;
  }

  /** A month is days 0–29, 30–59, ... */
  static final long MONTH = 30;

  public long sentInMonth(String account, long day) {
    long month = Math.floorDiv(day, MONTH);
    long s = 0;
    for (Transaction x : txns) if (x.kind == Transaction.Kind.TRANSFER && month >= 0) s += Math.max(0, -x.amountFor(account));
    return s;
  }
}
