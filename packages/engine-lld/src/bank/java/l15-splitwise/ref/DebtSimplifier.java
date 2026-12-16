import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Fewer transfers: the biggest debtor repeatedly pays the biggest creditor. */
public class DebtSimplifier {
  List<String> plan(Map<String, Long> nets) {
    List<NetBalance> people = new ArrayList<>();
    for (Map.Entry<String, Long> e : nets.entrySet()) if (e.getValue() != 0) people.add(new NetBalance(e.getKey(), e.getValue()));
    List<String> out = new ArrayList<>();
    while (true) {
      people.sort((x, y) -> x.amount != y.amount ? Long.compare(x.amount, y.amount) : x.id.compareTo(y.id));
      if (people.isEmpty()) break;
      NetBalance debtor = people.get(0);
      NetBalance creditor = people.get(people.size() - 1);
      if (debtor.amount >= 0) break;
      long amount = Math.min(-debtor.amount, creditor.amount);
      out.add(debtor.id + " pays " + creditor.id + " " + amount);
      debtor.amount += amount;
      creditor.amount -= amount;
    }
    return out;
  }
}
