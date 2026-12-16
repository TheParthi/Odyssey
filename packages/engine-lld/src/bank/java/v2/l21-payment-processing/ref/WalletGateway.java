import java.util.LinkedHashMap;
import java.util.Map;

public class WalletGateway implements Gateway {
  private final Map<String, Long> balances = new LinkedHashMap<>();

  private long balanceOf(String customer) {
    return balances.getOrDefault(customer, 0L);
  }

  long topUp(String customer, long amount) {
    long next = balanceOf(customer) + amount;
    balances.put(customer, next);
    return next;
  }

  public String charge(String customer, long amount) {
    long balance = balanceOf(customer);
    if (balance < amount) return "wallet declined: balance " + balance + " < " + amount;
    balances.put(customer, balance - amount);
    return null;
  }

  public void refund(String customer, long amount) {
    topUp(customer, amount);
  }
}
