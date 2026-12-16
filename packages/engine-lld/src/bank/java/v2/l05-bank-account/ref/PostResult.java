/** What posting gives back: the new transaction, or the refusal text when an account would go below zero. */
public class PostResult {
  private final Transaction tx;
  private final String refused;

  PostResult(Transaction tx, String refused) {
    this.tx = tx;
    this.refused = refused;
  }

  public Transaction tx() { return tx; }
  public String refused() { return refused; }
  public boolean isRefused() { return refused != null; }
}
