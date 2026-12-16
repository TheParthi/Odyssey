import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class WalletService {
  static final String BANK = "#bank";

  private final Map<String, Account> accounts = new HashMap<>();
  private final Ledger ledger = new Ledger();

  static String money(long d) {
    return d >= 0 ? "+" + d : "−" + (-d);
  }

  static void positive(long amount, boolean whole) {
    if (!whole || amount < 1) throw new IllegalArgumentException("Amount must be a positive whole number");
  }

  private static List<Leg> legs(String a, long da, String b, long db) {
    List<Leg> out = new ArrayList<>();
    out.add(new Leg(a, da));
    out.add(new Leg(b, db));
    return out;
  }

  public String open(String user, String tier) {
    if (accounts.containsKey(user)) throw new IllegalArgumentException("Duplicate wallet " + user);
    accounts.put(user, new Account(user, KycTier.named(tier), tier));
    return user + ": wallet opened (" + tier + " KYC)";
  }

  public String setKyc(String user, String tier) {
    account(user).setTier(KycTier.named(tier), tier);
    return user + ": KYC " + tier;
  }

  public String topUp(String id, String user, long amount, boolean whole) {
    Account acc = account(user);
    positive(amount, whole);
    String fp = "topup|" + user + "|" + amount;
    String replay = replay(id, fp);
    if (replay != null) return replay;
    long after = ledger.balance(user) + amount;
    if (acc.exceedsCap(after)) return "refused: " + user + "'s " + acc.tier().name + " wallet would exceed " + acc.tier().maxBalance + " (" + after + ")";
    ledger.post(new Transaction(id, Transaction.Kind.TOPUP, legs(BANK, -amount, user, amount), fp, null));
    return id + ": " + user + " +" + amount + " from bank (balance " + after + ")";
  }

  public String transfer(String id, String from, String to, long amount, boolean whole, long day) {
    Account src = account(from);
    Account dst = account(to);
    positive(amount, whole);
    if (from.equals(to)) throw new IllegalArgumentException("Cannot transfer to the same wallet");
    String fp = "transfer|" + from + "|" + to + "|" + amount;
    String replay = replay(id, fp);
    if (replay != null) return replay;
    long have = ledger.balance(from);
    if (have < amount) return "refused: " + from + " has " + have + ", needs " + amount;
    long today = ledger.sentOn(from, day) + amount;
    if (src.tier().overDaily(today)) return "refused: " + from + "'s daily limit " + src.tier().dailyOut + " would be exceeded (" + today + ")";
    long month = ledger.sentInMonth(from, day) + amount;
    if (src.tier().overMonthly(month)) return "refused: " + from + "'s monthly limit " + src.tier().monthlyOut + " would be exceeded (" + month + ")";
    if (dst.exceedsCap(ledger.balance(to) + amount)) return "refused: " + to + "'s " + dst.tier().name + " wallet would exceed " + dst.tier().maxBalance + " (" + (ledger.balance(to) + amount) + ")";
    ledger.post(new Transaction(id, Transaction.Kind.TRANSFER, legs(from, -amount, to, amount), fp, day));
    return id + ": " + from + " → " + to + " " + amount + " (" + from + " " + ledger.balance(from) + ", " + to + " " + ledger.balance(to) + ")";
  }

  public String withdraw(String id, String user, long amount, boolean whole) {
    account(user);
    positive(amount, whole);
    String fp = "withdraw|" + user + "|" + amount;
    String replay = replay(id, fp);
    if (replay != null) return replay;
    long have = ledger.balance(user);
    if (have < amount) return "refused: " + user + " has " + have + ", needs " + amount;
    ledger.post(new Transaction(id, Transaction.Kind.WITHDRAW, legs(user, -amount, BANK, amount), fp, null));
    return id + ": " + user + " −" + amount + " to bank (balance " + ledger.balance(user) + ")";
  }

  public String reverse(String id) {
    Transaction tx = ledger.find(id);
    if (tx == null) throw new IllegalArgumentException("Unknown transaction " + id);
    if (tx.kind != Transaction.Kind.TRANSFER) return "refused: only transfers can be reversed";
    if (tx.isReversed()) return "refused: " + id + " is already reversed";
    String from = tx.legs.get(0).account;
    long out = tx.legs.get(0).delta;
    String to = tx.legs.get(1).account;
    long amount = -out;
    long have = ledger.balance(to);
    if (have < amount) return "refused: " + to + " has only " + have + " of " + amount + " to reverse";
    // A reversal is a new, opposite transaction; the original stays in the history.
    ledger.post(new Transaction(id + "-rev", Transaction.Kind.REVERSAL, legs(to, -amount, from, amount), "reversal|" + id, null));
    tx.markReversed();
    return id + " reversed: " + to + " → " + from + " " + amount + " (" + from + " " + ledger.balance(from) + ", " + to + " " + ledger.balance(to) + ")";
  }

  public String statement(String user) {
    account(user);
    List<String> lines = new ArrayList<>();
    for (Entry e : ledger.entries(user)) lines.add(money(e.amount) + " " + e.txId);
    return user + ": " + (lines.isEmpty() ? "no activity" : String.join(", ", lines)) + "; balance " + ledger.balance(user);
  }

  /** Same id and same request: report it was applied. Same id, different request: refuse. */
  private String replay(String id, String fingerprint) {
    Transaction earlier = ledger.find(id);
    if (earlier == null) return null;
    return earlier.fingerprint.equals(fingerprint) ? id + ": already applied" : "refused: " + id + " was used for a different request";
  }

  private Account account(String user) {
    Account a = accounts.get(user);
    if (a == null) throw new IllegalArgumentException("Unknown wallet " + user);
    return a;
  }
}
