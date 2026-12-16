// Planted bug: the loan limit check is off by one, so a member already holding the maximum can borrow one more copy.
import java.util.LinkedHashSet;
import java.util.Set;

public class Member {
  private final Set<String> onLoan = new LinkedHashSet<>();
  private final String id;

  Member(String id) {
    this.id = id;
  }

  public String id() { return id; }
  void addLoan(String copyId) { onLoan.add(copyId); }
  void removeLoan(String copyId) { onLoan.remove(copyId); }

  public boolean canBorrow() {
    return onLoan.size() <= Library.MAX_LOANS;
  }
}
