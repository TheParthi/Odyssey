import java.util.LinkedHashMap;
import java.util.Map;

public class BankService {
  private final Map<String, Account> accounts = new LinkedHashMap<>();

  void open(Account account) {
    if (accounts.containsKey(account.card())) throw new IllegalArgumentException("Card " + account.card() + " already exists");
    accounts.put(account.card(), account);
  }

  void newDay() {
    for (Account account : accounts.values()) account.newDay();
  }

  Account find(String card) {
    return accounts.get(card);
  }
}
