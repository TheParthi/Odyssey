public class Account {
  private final String card;
  private final String pin;
  private long balance;
  private boolean blocked = false;

  Account(String card, String pin, long balance) {
    this.card = card;
    this.pin = pin;
    this.balance = balance;
  }

  public String card() { return card; }
  public long balance() { return balance; }
  public boolean isBlocked() { return blocked; }
  public boolean pinMatches(String attempt) { return pin.equals(attempt); }
  void debit(long amount) { balance -= amount; }
  void block() { blocked = true; }
}
