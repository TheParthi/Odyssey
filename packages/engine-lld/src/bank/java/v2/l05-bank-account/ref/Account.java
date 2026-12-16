public class Account {
  private final String id;
  private final long overdraft;

  Account(String id, long overdraft) {
    this.id = id;
    this.overdraft = overdraft;
  }

  public String id() { return id; }
  public long overdraft() { return overdraft; }
}
