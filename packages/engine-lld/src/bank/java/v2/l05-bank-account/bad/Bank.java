// Planted bug: every account is given the premium 1000 overdraft, not only premium ones.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Bank {
  private final Map<String, Account> accounts = new HashMap<>();
  private final Ledger ledger = new Ledger();

  public String open(String id, boolean premium) {
    if (accounts.containsKey(id)) throw new IllegalArgumentException("Account " + id + " already exists");
    accounts.put(id, new Account(id, 1000));
    return premium ? "opened " + id + " (premium, overdraft 1000)" : "opened " + id;
  }

  public String deposit(String id, double amount) {
    return move("deposit " + Bank.fmt(amount) + " to " + id, Ledger.CASH, known(id), amount);
  }

  public String withdraw(String id, double amount) {
    return move("withdraw " + Bank.fmt(amount) + " from " + id, known(id), Ledger.CASH, amount);
  }

  public String transfer(String from, String to, double amount) {
    return move("transfer " + Bank.fmt(amount) + " " + from + "→" + to, known(from), known(to), amount);
  }

  public String reverse(String txId) {
    Transaction original = ledger.find(txId);
    if (original.isReversed()) return "refused: " + txId + " already reversed";
    List<Entry> legs = new ArrayList<>();
    for (Entry leg : original.legs()) legs.add(new Entry(leg.account(), -leg.amount()));
    PostResult result = ledger.post("reversal of " + txId, legs, this::minimum);
    if (result.isRefused()) return result.refused();
    original.markReversed();
    return result.tx().id() + ": " + result.tx().label();
  }

  public String balance(String id) {
    return id + " balance " + ledger.balance(known(id));
  }

  public String audit() {
    return ledger.total() == 0 ? "ledger balanced" : "LEDGER OUT OF BALANCE";
  }

  private String move(String label, String from, String to, double amount) {
    if (amount != Math.floor(amount) || amount <= 0) throw new IllegalArgumentException("Amount must be a positive whole number");
    long whole = (long) amount;
    List<Entry> legs = new ArrayList<>();
    legs.add(new Entry(from, -whole));
    legs.add(new Entry(to, whole));
    PostResult result = ledger.post(label, legs, this::minimum);
    return result.isRefused() ? result.refused() : result.tx().id() + ": " + result.tx().label();
  }

  private long minimum(String id) {
    return -accounts.get(id).overdraft();
  }

  private String known(String id) {
    if (!accounts.containsKey(id)) throw new IllegalArgumentException("Unknown account " + id);
    return id;
  }

  /** Labels only show valid (whole) amounts; a fraction is refused before the label is used. */
  private static String fmt(double amount) {
    return amount == Math.floor(amount) ? String.valueOf((long) amount) : String.valueOf(amount);
  }
}
