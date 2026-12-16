// Planted bug: the shares split divides by the number of people instead of the total weight, so 2:1:1 shares come out wrong.
// Splitwise (lld-15): the reference design in C++.
// Amounts are whole cents; split rules are strategies; debts are kept pairwise.
#include <algorithm>
#include <cmath>
#include <map>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using Cents = std::vector<long long>;

static std::string joinWith(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

static long long floorDiv(long long a, long long b) {
  long long q = a / b;
  if ((a % b != 0) && ((a < 0) != (b < 0))) q--;
  return q;
}

// Integer cents: the leftover cents go one each to the first participants.
static Cents spread(long long amount, const Cents& weights, long long total) {
  Cents base;
  long long sum = 0;
  for (long long w : weights) {
    base.push_back(floorDiv(amount * w, total));
    sum += base.back();
  }
  long long left = amount - sum;
  for (size_t i = 0; left > 0 && !base.empty(); i++, left--) base[i % base.size()] += 1;
  return base;
}

class SplitStrategy {
 public:
  virtual ~SplitStrategy() = default;
  virtual Cents shares(long long amount, size_t count, const Cents& input) = 0;
};

class EqualSplit : public SplitStrategy {
 public:
  Cents shares(long long amount, size_t count, const Cents&) override { return spread(amount, Cents(count, 1), static_cast<long long>(count)); }
};

class ExactSplit : public SplitStrategy {
 public:
  Cents shares(long long amount, size_t count, const Cents& input) override {
    if (input.size() != count) odyssey::refuse("Give one exact share per participant");
    long long sum = 0;
    for (long long x : input) sum += x;
    if (sum != amount) odyssey::refuse("Exact shares must add up to " + std::to_string(amount));
    return input;
  }
};

class PercentSplit : public SplitStrategy {
 public:
  Cents shares(long long amount, size_t count, const Cents& input) override {
    if (input.size() != count) odyssey::refuse("Give one percentage per participant");
    long long sum = 0;
    for (long long x : input) sum += x;
    if (sum != 100) odyssey::refuse("Percentages must add up to 100");
    return spread(amount, input, 100);
  }
};

// Split by weights, e.g. 2:1:1: each person pays their weight over the total weight.
class SharesSplit : public SplitStrategy {
 public:
  Cents shares(long long amount, size_t count, const Cents& input) override {
    if (input.size() != count) odyssey::refuse("Give one share weight per participant");
    long long total = 0;
    for (long long w : input) {
      if (w < 1) odyssey::refuse("Share weights must be whole numbers of at least 1");
      total += w;
    }
    return spread(amount, input, static_cast<long long>(count));
  }
};

// Pairwise debts: key (a, b) with a < b; a positive value means a owes b. Kept in insertion order.
class BalanceSheet {
 public:
  void add(const std::string& debtor, const std::string& creditor, long long amount) {
    if (debtor == creditor || amount == 0) return;
    bool debtorFirst = debtor < creditor;
    const std::string& a = debtorFirst ? debtor : creditor;
    const std::string& b = debtorFirst ? creditor : debtor;
    long long signedAmount = debtor == a ? amount : -amount;
    for (auto& p : pairs)
      if (p.a == a && p.b == b) {
        p.v += signedAmount;
        return;
      }
    pairs.push_back(Pair{a, b, signedAmount});
  }
  long long owed(const std::string& debtor, const std::string& creditor) const {
    bool debtorFirst = debtor < creditor;
    const std::string& a = debtorFirst ? debtor : creditor;
    const std::string& b = debtorFirst ? creditor : debtor;
    long long v = 0;
    for (const auto& p : pairs)
      if (p.a == a && p.b == b) v = p.v;
    return std::max(0LL, debtor == a ? v : -v);
  }
  std::vector<std::string> lines() const {
    std::vector<Pair> sorted = pairs;
    // The JS reference sorts the keys with localeCompare; comparing the two names in turn gives the
    // same order for the plain lowercase names the scenarios use.
    std::stable_sort(sorted.begin(), sorted.end(), [](const Pair& x, const Pair& y) { return x.a != y.a ? x.a < y.a : x.b < y.b; });
    std::vector<std::string> out;
    for (const auto& p : sorted) {
      if (p.v > 0) out.push_back(p.a + " owes " + p.b + " " + std::to_string(p.v));
      if (p.v < 0) out.push_back(p.b + " owes " + p.a + " " + std::to_string(-p.v));
    }
    return out;
  }
  std::vector<std::pair<std::string, long long>> nets() const {
    std::vector<std::pair<std::string, long long>> net;
    auto bump = [&net](const std::string& who, long long by) {
      for (auto& n : net)
        if (n.first == who) {
          n.second += by;
          return;
        }
      net.emplace_back(who, by);
    };
    for (const auto& p : pairs) {
      bump(p.a, -p.v);
      bump(p.b, p.v);
    }
    return net;
  }

 private:
  struct Pair {
    std::string a;
    std::string b;
    long long v;
  };
  std::vector<Pair> pairs;
};

// Fewer transfers: the biggest debtor repeatedly pays the biggest creditor.
class DebtSimplifier {
 public:
  std::vector<std::string> plan(const std::vector<std::pair<std::string, long long>>& nets) const {
    std::vector<std::pair<std::string, long long>> people;
    for (const auto& n : nets)
      if (n.second != 0) people.push_back(n);
    std::vector<std::string> out;
    for (;;) {
      std::stable_sort(people.begin(), people.end(), [](const auto& x, const auto& y) { return x.second != y.second ? x.second < y.second : x.first < y.first; });
      if (people.empty()) break;
      auto& debtor = people.front();
      auto& creditor = people.back();
      if (debtor.second >= 0) break;
      long long amount = std::min(-debtor.second, creditor.second);
      out.push_back(debtor.first + " pays " + creditor.first + " " + std::to_string(amount));
      debtor.second += amount;
      creditor.second -= amount;
    }
    return out;
  }
};

class ExpenseManager {
 public:
  ExpenseManager() {
    strategies.emplace_back("equal", std::make_unique<EqualSplit>());
    strategies.emplace_back("exact", std::make_unique<ExactSplit>());
    strategies.emplace_back("percent", std::make_unique<PercentSplit>());
    strategies.emplace_back("shares", std::make_unique<SharesSplit>());
  }
  void addUser(const std::string& id) {
    if (!isUser(id)) users.push_back(id);
  }
  std::string expense(const std::string& paidBy, double amountValue, const std::string& split, const std::vector<std::string>& among, const Cents& input) {
    known(paidBy);
    for (const auto& u : among) known(u);
    if (amountValue != std::floor(amountValue) || std::isinf(amountValue) || amountValue <= 0) odyssey::refuse("Amount must be a positive whole number");
    long long amount = static_cast<long long>(amountValue);
    if (among.empty()) odyssey::refuse("An expense needs at least one participant");
    SplitStrategy* strategy = nullptr;
    for (auto& s : strategies)
      if (s.first == split) strategy = s.second.get();
    if (strategy == nullptr) odyssey::refuse("Unknown split " + split);
    Cents shares = strategy->shares(amount, among.size(), input);
    std::vector<std::string> parts;
    for (size_t i = 0; i < among.size(); i++) {
      long long share = i < shares.size() ? shares[i] : 0;
      sheet.add(among[i], paidBy, share);
      parts.push_back(among[i] + " " + std::to_string(share));
    }
    return paidBy + " paid " + std::to_string(amount) + ": " + joinWith(parts, ", ");
  }
  std::string settle(const std::string& from, const std::string& to, long long amount) {
    known(from);
    known(to);
    long long owed = sheet.owed(from, to);
    if (amount > owed) return "refused: " + from + " owes " + to + " " + std::to_string(owed);
    sheet.add(to, from, amount);
    return from + " paid " + to + " " + std::to_string(amount);
  }
  std::string balances() const {
    std::vector<std::string> lines = sheet.lines();
    return lines.empty() ? "all settled" : joinWith(lines, "; ");
  }
  std::string simplify() const {
    std::vector<std::string> plan = DebtSimplifier().plan(sheet.nets());
    return plan.empty() ? "nothing to pay" : joinWith(plan, "; ");
  }

 private:
  std::vector<std::string> users;
  BalanceSheet sheet;
  std::vector<std::pair<std::string, std::unique_ptr<SplitStrategy>>> strategies;
  bool isUser(const std::string& u) const { return std::find(users.begin(), users.end(), u) != users.end(); }
  void known(const std::string& u) const {
    if (!isUser(u)) odyssey::refuse("Unknown user " + u);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  ExpenseManager m;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "user") {
      m.addUser(o.str("id"));
      out.push_back("user " + o.str("id"));
    } else if (o.op == "expense") out.push_back(m.expense(o.str("paidBy"), o.dbl("amount"), o.str("split"), o.strings("among"), o.has("shares") ? o.nums("shares") : Cents()));
    else if (o.op == "settle") out.push_back(m.settle(o.str("from"), o.str("to"), o.num("amount")));
    else if (o.op == "balances") out.push_back(m.balances());
    else if (o.op == "simplify") out.push_back(m.simplify());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
