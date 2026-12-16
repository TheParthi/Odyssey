import java.util.Collections;
import java.util.List;

public class Transaction {
  private boolean reversed = false;
  private final String id;
  private final String label;
  private final List<Entry> legs;

  Transaction(String id, String label, List<Entry> legs) {
    this.id = id;
    this.label = label;
    this.legs = legs;
  }

  public String id() { return id; }
  public String label() { return label; }
  public List<Entry> legs() { return Collections.unmodifiableList(legs); }
  public boolean isReversed() { return reversed; }
  void markReversed() { reversed = true; }
}
