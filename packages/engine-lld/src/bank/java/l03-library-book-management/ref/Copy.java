public class Copy {
  private Loan loan = null;
  private final String id;
  private final Book book;

  Copy(String id, Book book) {
    this.id = id;
    this.book = book;
  }

  public String id() { return id; }
  public Book book() { return book; }
  public Loan loan() { return loan; }
  public boolean isAvailable() { return loan == null; }
  void lend(Loan next) { loan = next; }
  void clearLoan() { loan = null; }
}
