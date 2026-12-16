import java.util.HashMap;
import java.util.Map;

public class Library {
  static final long LOAN_DAYS = 14;
  static final long FINE_PER_DAY = 5;
  static final int MAX_LOANS = 2;

  private final Catalog catalog = new Catalog();
  private final Map<String, Member> members = new HashMap<>();

  public String addBook(String isbn, String title, long copies) {
    if (copies < 1) throw new IllegalArgumentException("A book needs at least one copy");
    catalog.add(new Book(isbn, title), copies);
    return "added " + copies + " × " + title;
  }

  public String join(String id) {
    members.put(id, new Member(id));
    return "member " + id;
  }

  public String borrow(String memberId, String isbn, long day) {
    Member member = member(memberId);
    if (!member.canBorrow()) return "refused: " + memberId + " has " + MAX_LOANS + " loans";
    Copy copy = catalog.firstAvailable(isbn);
    if (copy == null) return "refused: no copy of " + isbn + " available";
    copy.lend(new Loan(memberId, day + LOAN_DAYS));
    member.addLoan(copy.id());
    return memberId + " borrowed " + copy.id() + ", due day " + (day + LOAN_DAYS);
  }

  public String giveBack(String copyId, long day) {
    Copy copy = catalog.copy(copyId);
    Loan loan = copy.loan();
    if (loan == null) throw new IllegalArgumentException("Copy " + copyId + " is not on loan");
    long late = Math.max(0, day - loan.dueDay());
    copy.clearLoan();
    member(loan.memberId()).removeLoan(copyId);
    return late == 0 ? copyId + " returned" : copyId + " returned " + late + " days late, fine " + (late * FINE_PER_DAY);
  }

  public Member member(String id) {
    Member found = members.get(id);
    if (found == null) throw new IllegalArgumentException("Unknown member " + id);
    return found;
  }
}
