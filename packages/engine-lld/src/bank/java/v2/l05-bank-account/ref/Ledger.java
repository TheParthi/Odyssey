import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.ToLongFunction;

public class Ledger {
  /** The bank's own side of cash moving in and out. It may go negative; customer accounts may not. */
  static final String CASH = "__cash__";

  private final Map<String, Transaction> txs = new LinkedHashMap<>();
  private long nextNumber = 1;

  public long balance(String account) {
    long sum = 0;
    for (Transaction tx : txs.values()) for (Entry leg : tx.legs()) if (leg.account().equals(account)) sum += leg.amount();
    return sum;
  }

  /** Posts a balanced transaction, or refuses it if any customer account would go below its minimum. */
  public PostResult post(String label, List<Entry> legs, ToLongFunction<String> minimum) {
    long total = 0;
    for (Entry leg : legs) total += leg.amount();
    if (total != 0) throw new IllegalArgumentException("Transaction legs must sum to zero");
    for (Entry leg : legs) {
      long after = balance(leg.account()) + leg.amount();
      if (!leg.account().equals(CASH) && after < minimum.applyAsLong(leg.account())) return new PostResult(null, "refused: " + leg.account() + " has " + balance(leg.account()) + ", needs " + (-leg.amount()));
    }
    Transaction tx = new Transaction("tx" + (nextNumber++), label, legs);
    txs.put(tx.id(), tx);
    return new PostResult(tx, null);
  }

  public Transaction find(String id) {
    Transaction tx = txs.get(id);
    if (tx == null) throw new IllegalArgumentException("Unknown transaction " + id);
    return tx;
  }

  public long total() {
    long sum = 0;
    for (Transaction tx : txs.values()) for (Entry leg : tx.legs()) sum += leg.amount();
    return sum;
  }
}
