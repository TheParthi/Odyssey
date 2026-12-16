import java.util.HashMap;
import java.util.Map;

public class Inventory {
  private final Map<String, Slot> slots = new HashMap<>();

  public void stock(String code, String name, long price, long qty) {
    if (price <= 0 || qty < 0) throw new IllegalArgumentException("Invalid stock for " + code + ": price must be positive and quantity not negative");
    slots.put(code, new Slot(name, price, qty));
  }

  public Slot find(String code) {
    Slot slot = slots.get(code);
    if (slot == null) throw new IllegalArgumentException("Unknown product code " + code);
    return slot;
  }
}
