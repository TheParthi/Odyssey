public class Loan {
  private final String memberId;
  private final long dueDay;

  Loan(String memberId, long dueDay) {
    this.memberId = memberId;
    this.dueDay = dueDay;
  }

  public String memberId() { return memberId; }
  public long dueDay() { return dueDay; }
}
