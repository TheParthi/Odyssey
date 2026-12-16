import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class ExpenseManager {
  private final Set<String> users = new LinkedHashSet<>();
  private final BalanceSheet sheet = new BalanceSheet();
  private final Map<String, SplitStrategy> strategies = new LinkedHashMap<>();

  ExpenseManager() {
    strategies.put("equal", new EqualSplit());
    strategies.put("exact", new ExactSplit());
    strategies.put("percent", new PercentSplit());
    strategies.put("shares", new SharesSplit());
  }

  void addUser(String id) {
    users.add(id);
  }

  String expense(String paidBy, double amountValue, String split, List<String> among, List<Long> input) {
    known(paidBy);
    for (String u : among) known(u);
    if (amountValue != Math.floor(amountValue) || Double.isInfinite(amountValue) || amountValue <= 0) throw new IllegalArgumentException("Amount must be a positive whole number");
    long amount = (long) amountValue;
    if (among.isEmpty()) throw new IllegalArgumentException("An expense needs at least one participant");
    SplitStrategy strategy = strategies.get(split);
    if (strategy == null) throw new IllegalArgumentException("Unknown split " + split);
    List<Long> shares = strategy.shares(amount, among.size(), input);
    List<String> parts = new ArrayList<>();
    for (int i = 0; i < among.size(); i++) {
      long share = i < shares.size() ? shares.get(i) : 0;
      sheet.add(among.get(i), paidBy, share);
      parts.add(among.get(i) + " " + share);
    }
    return paidBy + " paid " + amount + ": " + String.join(", ", parts);
  }

  String settle(String from, String to, long amount) {
    known(from);
    known(to);
    long owed = sheet.owed(from, to);
    if (amount > owed) return "refused: " + from + " owes " + to + " " + owed;
    sheet.add(to, from, amount);
    return from + " paid " + to + " " + amount;
  }

  String balances() {
    List<String> lines = sheet.lines();
    return lines.isEmpty() ? "all settled" : String.join("; ", lines);
  }

  String simplify() {
    List<String> plan = new DebtSimplifier().plan(sheet.nets());
    return plan.isEmpty() ? "nothing to pay" : String.join("; ", plan);
  }

  private void known(String u) {
    if (!users.contains(u)) throw new IllegalArgumentException("Unknown user " + u);
  }
}
