/** A kind of membership, with the number of loans it allows. */
public class MembershipType {
  private final String name;
  private final int maxLoans;

  MembershipType(String name, int maxLoans) {
    this.name = name;
    this.maxLoans = maxLoans;
  }

  public String name() { return name; }
  public int maxLoans() { return maxLoans; }
}
