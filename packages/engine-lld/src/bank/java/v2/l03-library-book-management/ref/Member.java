import java.util.LinkedHashSet;
import java.util.Set;

public class Member {
  private final Set<String> onLoan = new LinkedHashSet<>();
  private final String id;
  private final MembershipType type;

  Member(String id, MembershipType type) {
    this.id = id;
    this.type = type;
  }

  public String id() { return id; }
  public MembershipType type() { return type; }
  void addLoan(String copyId) { onLoan.add(copyId); }
  void removeLoan(String copyId) { onLoan.remove(copyId); }

  public boolean canBorrow() {
    return onLoan.size() < type.maxLoans();
  }
}
