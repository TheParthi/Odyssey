public class Entry {
  private final String account;
  private final long amount;

  Entry(String account, long amount) {
    this.account = account;
    this.amount = amount;
  }

  public String account() { return account; }
  public long amount() { return amount; }
}
