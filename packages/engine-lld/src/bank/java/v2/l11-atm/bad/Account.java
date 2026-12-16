// Planted bug: the daily counter is never added to, so a card can withdraw past the limit in several smaller amounts.
public class Account {
  static final long DAILY_LIMIT = 20000;

  private final String card;
  private final String pin;
  private long balance;
  private boolean blocked = false;
  private long withdrawnToday = 0;

  Account(String card, String pin, long balance) {
    this.card = card;
    this.pin = pin;
    this.balance = balance;
  }

  public String card() { return card; }
  public long balance() { return balance; }
  public boolean isBlocked() { return blocked; }
  public boolean pinMatches(String attempt) { return pin.equals(attempt); }
  public long withdrawnToday() { return withdrawnToday; }
  void debit(long amount) {
    balance -= amount;
  }
  void newDay() { withdrawnToday = 0; }
  void block() { blocked = true; }
}
