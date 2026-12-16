import java.util.HashMap;
import java.util.Map;

public class CardsOnFile implements PaymentGateway {
  private final Map<String, Boolean> working = new HashMap<>();

  public void set(String customer, boolean works) {
    working.put(customer, works);
  }

  /** A simulated card either works or declines, whatever the amount. */
  public boolean charge(String customer, long amount) {
    Boolean w = working.get(customer);
    return w == null ? true : w;
  }
}
