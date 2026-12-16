// Planted bug: staff are given the student limit of 5 loans instead of 10.
// Library Book Management (lld-03): the reference design in C++.
// Members ask for a book (ISBN) and receive a specific copy; loans last 14 days.
#include <algorithm>
#include <map>
#include <memory>
#include <optional>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

const long long LOAN_DAYS = 14;
const long long FINE_PER_DAY = 5;
const size_t MAX_LOANS = 2;

// A kind of membership, with the number of loans it allows.
struct MembershipType {
  std::string name;
  size_t maxLoans;
};

const std::vector<MembershipType> TYPES = {{"basic", MAX_LOANS}, {"student", 5}, {"staff", 5}};

struct Book {
  std::string isbn;
  std::string title;
};

struct Loan {
  std::string memberId;
  long long dueDay;
};

struct Copy {
  std::optional<Loan> loan;
  std::string id;
  std::shared_ptr<Book> book;
};

class Member {
 public:
  std::set<std::string> onLoan;
  std::string id;
  const MembershipType* type;
  Member(std::string id, const MembershipType* type) : id(std::move(id)), type(type) {}
  bool canBorrow() const { return onLoan.size() < type->maxLoans; }
};

class Catalog {
 public:
  void add(const std::shared_ptr<Book>& book, long long count) {
    std::vector<Copy*>& list = byIsbn[book->isbn];
    for (long long i = 0; i < count; i++) {
      std::string id = book->isbn + "-" + std::to_string(list.size() + 1);
      auto copy = std::make_unique<Copy>(Copy{std::nullopt, id, book});
      list.push_back(copy.get());
      copies[id] = std::move(copy);
    }
  }
  // The first copy not on loan, or nullptr when every copy is out.
  Copy* firstAvailable(const std::string& isbn) {
    auto it = byIsbn.find(isbn);
    if (it == byIsbn.end()) odyssey::refuse("No book with ISBN " + isbn);
    for (Copy* c : it->second)
      if (!c->loan) return c;
    return nullptr;
  }
  Copy& copy(const std::string& id) {
    auto it = copies.find(id);
    if (it == copies.end()) odyssey::refuse("No copy " + id);
    return *it->second;
  }

 private:
  std::map<std::string, std::unique_ptr<Copy>> copies;
  std::map<std::string, std::vector<Copy*>> byIsbn;
};

class Library {
 public:
  Catalog catalog;

  std::string addBook(const std::string& isbn, const std::string& title, long long copies) {
    if (copies < 1) odyssey::refuse("A book needs at least one copy");
    catalog.add(std::make_shared<Book>(Book{isbn, title}), copies);
    return "added " + std::to_string(copies) + " \xC3\x97 " + title;
  }
  std::string join(const std::string& id, const std::string& typeName) {
    const MembershipType* type = nullptr;
    for (const MembershipType& t : TYPES)
      if (t.name == typeName) type = &t;
    if (type == nullptr) odyssey::refuse("Unknown membership type " + typeName);
    members.erase(id);
    members.emplace(id, Member(id, type));
    return "member " + id;
  }
  std::string borrow(const std::string& memberId, const std::string& isbn, long long day) {
    Member& m = member(memberId);
    if (!m.canBorrow()) return "refused: " + memberId + " has " + std::to_string(m.type->maxLoans) + " loans";
    Copy* copy = catalog.firstAvailable(isbn);
    if (copy == nullptr) return "refused: no copy of " + isbn + " available";
    copy->loan = Loan{memberId, day + LOAN_DAYS};
    m.onLoan.insert(copy->id);
    return memberId + " borrowed " + copy->id + ", due day " + std::to_string(day + LOAN_DAYS);
  }
  std::string giveBack(const std::string& copyId, long long day) {
    Copy& copy = catalog.copy(copyId);
    if (!copy.loan) odyssey::refuse("Copy " + copyId + " is not on loan");
    Loan loan = *copy.loan;
    long long late = std::max(0LL, day - loan.dueDay);
    copy.loan.reset();
    member(loan.memberId).onLoan.erase(copyId);
    return late == 0 ? copyId + " returned" : copyId + " returned " + std::to_string(late) + " days late, fine " + std::to_string(late * FINE_PER_DAY);
  }
  Member& member(const std::string& id) {
    auto it = members.find(id);
    if (it == members.end()) odyssey::refuse("Unknown member " + id);
    return it->second;
  }

 private:
  std::map<std::string, Member> members;
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  Library lib;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "addBook") out.push_back(lib.addBook(o.str("isbn"), o.str("title"), o.num("copies")));
    else if (o.op == "join") out.push_back(lib.join(o.str("member"), o.has("type") ? o.str("type") : "basic"));
    else if (o.op == "borrow") out.push_back(lib.borrow(o.str("member"), o.str("isbn"), o.num("day")));
    else if (o.op == "return") out.push_back(lib.giveBack(o.str("copy"), o.num("day")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
