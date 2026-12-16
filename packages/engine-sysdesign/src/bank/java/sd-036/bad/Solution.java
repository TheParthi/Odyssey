// Planted bug: deduplication is keyed on the message content (account and amount) instead of the message id.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-036 Idempotent consumer: apply each message id once; redeliveries are recorded and skipped. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Set<String> processed = new HashSet<>();
    Map<String, Object> balances = new LinkedHashMap<>();
    List<Object> duplicates = new ArrayList<>();
    for (Object o : Json.list(in.get("deliveries"))) {
      Map<String, Object> d = Json.map(o);
      String id = Json.str(d.get("messageId"));
      String dedupe = Json.str(d.get("account")) + ":" + Json.write(d.get("amount"));
      double amount = Json.num(d.get("amount"));
      if (amount != Math.rint(amount)) throw new IllegalArgumentException(id + ": amounts are whole cents");
      if (processed.contains(dedupe)) {
        duplicates.add(id);
        continue;
      }
      String account = Json.str(d.get("account"));
      Object prior = balances.get(account);
      balances.put(account, (prior == null ? 0L : (Long) prior) + (long) amount);
      processed.add(dedupe);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("balances", balances);
    out.put("applied", (long) processed.size());
    out.put("duplicates", duplicates);
    return out;
  }
}
