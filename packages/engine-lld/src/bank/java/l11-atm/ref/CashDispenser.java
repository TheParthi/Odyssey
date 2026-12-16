import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class CashDispenser {
  static final long[] DENOMINATIONS = {2000, 500, 100};
  private final Map<Long, Long> count = new LinkedHashMap<>();

  CashDispenser() {
    for (long note : DENOMINATIONS) count.put(note, 0L);
  }

  void load(Op notes) {
    for (long note : DENOMINATIONS) {
      String key = String.valueOf(note);
      long added = 0;
      if (notes.has(key)) {
        if (!notes.isWhole(key)) throw new IllegalArgumentException("Note counts must be whole numbers, not negative");
        added = notes.num(key);
      }
      if (added < 0) throw new IllegalArgumentException("Note counts must be whole numbers, not negative");
      count.put(note, count.get(note) + added);
    }
  }

  /** Largest notes first; null when the amount cannot be made from the notes held. */
  Map<Long, Long> plan(long amount) {
    Map<Long, Long> take = new LinkedHashMap<>();
    long left = amount;
    for (long note : DENOMINATIONS) {
      long notesTaken = Math.min(Math.floorDiv(left, note), count.get(note));
      if (notesTaken > 0) take.put(note, notesTaken);
      left -= notesTaken * note;
    }
    return left == 0 ? take : null;
  }

  String dispense(Map<Long, Long> plan) {
    List<String> parts = new ArrayList<>();
    for (Map.Entry<Long, Long> line : plan.entrySet()) {
      count.put(line.getKey(), count.get(line.getKey()) - line.getValue());
      parts.add(line.getValue() + "×" + line.getKey());
    }
    return String.join(" ", parts);
  }
}
