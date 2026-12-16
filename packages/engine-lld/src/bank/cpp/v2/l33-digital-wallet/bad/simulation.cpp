// Planted bug: the monthly total counts every transfer ever made, so the limit never resets in a new month.
// Digital Wallet (lld-33): the reference design in C++.
#include <algorithm>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

const std::string BANK = "#bank";

std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t k = 0; k < parts.size(); k++) out += (k ? sep : "") + parts[k];
  return out;
}

std::string money(long long d) { return d >= 0 ? "+" + to_string(d) : "\xE2\x88\x92" + to_string(-d); }

void positive(long long amount, bool whole) {
  if (!whole || amount < 1) odyssey::refuse("Amount must be a positive whole number");
}

// Limits that depend on how well the user is verified.
struct KycTier {
  std::string name;
  std::optional<long long> maxBalance;
  long long dailyOut;
  long long monthlyOut;
  bool capExceeded(long long balance) const { return maxBalance && balance > *maxBalance; }
  bool overDaily(long long total) const { return total > dailyOut; }
  bool overMonthly(long long total) const { return total > monthlyOut; }
};

const KycTier BASIC{"basic", 10000, 5000, 12000};
const KycTier FULL{"full", std::nullopt, 50000, 200000};

// The tier with this name, or nullptr when there is none.
const KycTier* tierNamed(const std::string& name) {
  if (name == "basic") return &BASIC;
  if (name == "full") return &FULL;
  return nullptr;
}

class Account {
 public:
  std::string id;
  Account(std::string i, const KycTier* t, const std::string& name) : id(std::move(i)) { setTier(t, name); }
  void setTier(const KycTier* t, const std::string& name) {
    tierPtr = t;
    tierName = name;
  }
  const KycTier& tier() const {
    if (tierPtr == nullptr) odyssey::refuse("Unknown KYC tier " + tierName);
    return *tierPtr;
  }
  // Would this balance break the tier's cap?
  bool exceedsCap(long long balance) const { return tier().capExceeded(balance); }

 private:
  const KycTier* tierPtr = nullptr;
  std::string tierName;
};

// One side of a transaction: an account and the signed amount it moves.
struct Leg {
  std::string account;
  long long delta;
};

// One statement line: a transaction id and what it did to the account.
struct Entry {
  std::string txId;
  long long amount;
};

struct Transaction {
  bool reversed = false;
  std::string id;
  std::string kind;
  std::vector<Leg> legs;
  std::string fingerprint;
  std::optional<long long> day;
  Transaction(std::string i, std::string k, std::vector<Leg> l, std::string f, std::optional<long long> d)
      : id(std::move(i)), kind(std::move(k)), legs(std::move(l)), fingerprint(std::move(f)), day(d) {}
  long long amountFor(const std::string& account) const {
    long long s = 0;
    for (const auto& l : legs) if (l.account == account) s += l.delta;
    return s;
  }
};

// Double-entry, append-only. Balances are derived from entries; nothing is edited in place.
class Ledger {
 public:
  void post(std::unique_ptr<Transaction> tx) {
    long long sum = 0;
    for (const auto& l : tx->legs) sum += l.delta;
    if (sum != 0) odyssey::refuse("Unbalanced transaction " + tx->id);
    for (const auto& l : tx->legs) balances[l.account] = balance(l.account) + l.delta;
    txns.push_back(std::move(tx));
  }
  long long balance(const std::string& account) const {
    auto it = balances.find(account);
    return it == balances.end() ? 0 : it->second;
  }
  // The first transaction with this id, or nullptr.
  Transaction* find(const std::string& id) const {
    for (const auto& x : txns) if (x->id == id) return x.get();
    return nullptr;
  }
  std::vector<Entry> entries(const std::string& account) const {
    std::vector<Entry> out;
    for (const auto& x : txns) {
      bool touches = false;
      for (const auto& l : x->legs) if (l.account == account) touches = true;
      if (touches) out.push_back(Entry{x->id, x->amountFor(account)});
    }
    return out;
  }
  // A month is days 0-29, 30-59, ...
  static long long monthOf(long long day) { return day >= 0 ? day / 30 : -((-day + 29) / 30); }
  long long sentInMonth(const std::string& account, long long day) const {
    long long month = monthOf(day);
    long long s = 0;
    for (const auto& x : txns) if (x->kind == "transfer" && month >= 0) s += std::max(0LL, -x->amountFor(account));
    return s;
  }
  long long sentOn(const std::string& account, long long day) const {
    long long s = 0;
    for (const auto& x : txns) if (x->kind == "transfer" && x->day && *x->day == day) s += std::max(0LL, -x->amountFor(account));
    return s;
  }

 private:
  std::vector<std::unique_ptr<Transaction>> txns;
  std::map<std::string, long long> balances;
};

class WalletService {
 public:
  std::string open(const std::string& user, const std::string& tier) {
    if (accounts.count(user)) odyssey::refuse("Duplicate wallet " + user);
    accounts[user] = std::make_unique<Account>(user, tierNamed(tier), tier);
    return user + ": wallet opened (" + tier + " KYC)";
  }

  std::string setKyc(const std::string& user, const std::string& tier) {
    account(user).setTier(tierNamed(tier), tier);
    return user + ": KYC " + tier;
  }

  std::string topUp(const std::string& id, const std::string& user, long long amount, bool whole) {
    const Account& acc = account(user);
    positive(amount, whole);
    std::string fp = "topup|" + user + "|" + to_string(amount);
    std::optional<std::string> r = replay(id, fp);
    if (r) return *r;
    long long after = ledger.balance(user) + amount;
    if (acc.exceedsCap(after)) return "refused: " + user + "'s " + acc.tier().name + " wallet would exceed " + to_string(*acc.tier().maxBalance) + " (" + to_string(after) + ")";
    ledger.post(std::make_unique<Transaction>(id, "topup", std::vector<Leg>{{BANK, -amount}, {user, amount}}, fp, std::nullopt));
    return id + ": " + user + " +" + to_string(amount) + " from bank (balance " + to_string(after) + ")";
  }

  std::string transfer(const std::string& id, const std::string& from, const std::string& to, long long amount, bool whole, long long day) {
    const Account& src = account(from);
    const Account& dst = account(to);
    positive(amount, whole);
    if (from == to) odyssey::refuse("Cannot transfer to the same wallet");
    std::string fp = "transfer|" + from + "|" + to + "|" + to_string(amount);
    std::optional<std::string> r = replay(id, fp);
    if (r) return *r;
    long long have = ledger.balance(from);
    if (have < amount) return "refused: " + from + " has " + to_string(have) + ", needs " + to_string(amount);
    long long today = ledger.sentOn(from, day) + amount;
    if (src.tier().overDaily(today)) return "refused: " + from + "'s daily limit " + to_string(src.tier().dailyOut) + " would be exceeded (" + to_string(today) + ")";
    long long month = ledger.sentInMonth(from, day) + amount;
    if (src.tier().overMonthly(month)) return "refused: " + from + "'s monthly limit " + to_string(src.tier().monthlyOut) + " would be exceeded (" + to_string(month) + ")";
    if (dst.exceedsCap(ledger.balance(to) + amount))
      return "refused: " + to + "'s " + dst.tier().name + " wallet would exceed " + to_string(*dst.tier().maxBalance) + " (" + to_string(ledger.balance(to) + amount) + ")";
    ledger.post(std::make_unique<Transaction>(id, "transfer", std::vector<Leg>{{from, -amount}, {to, amount}}, fp, day));
    return id + ": " + from + " \xE2\x86\x92 " + to + " " + to_string(amount) + " (" + from + " " + to_string(ledger.balance(from)) + ", " + to + " " + to_string(ledger.balance(to)) + ")";
  }

  std::string withdraw(const std::string& id, const std::string& user, long long amount, bool whole) {
    account(user);
    positive(amount, whole);
    std::string fp = "withdraw|" + user + "|" + to_string(amount);
    std::optional<std::string> r = replay(id, fp);
    if (r) return *r;
    long long have = ledger.balance(user);
    if (have < amount) return "refused: " + user + " has " + to_string(have) + ", needs " + to_string(amount);
    ledger.post(std::make_unique<Transaction>(id, "withdraw", std::vector<Leg>{{user, -amount}, {BANK, amount}}, fp, std::nullopt));
    return id + ": " + user + " \xE2\x88\x92" + to_string(amount) + " to bank (balance " + to_string(ledger.balance(user)) + ")";
  }

  std::string reverse(const std::string& id) {
    Transaction* tx = ledger.find(id);
    if (tx == nullptr) odyssey::refuse("Unknown transaction " + id);
    if (tx->kind != "transfer") return "refused: only transfers can be reversed";
    if (tx->reversed) return "refused: " + id + " is already reversed";
    std::string from = tx->legs[0].account;
    long long out = tx->legs[0].delta;
    std::string to = tx->legs[1].account;
    long long amount = -out;
    long long have = ledger.balance(to);
    if (have < amount) return "refused: " + to + " has only " + to_string(have) + " of " + to_string(amount) + " to reverse";
    // A reversal is a new, opposite transaction; the original stays in the history.
    ledger.post(std::make_unique<Transaction>(id + "-rev", "reversal", std::vector<Leg>{{to, -amount}, {from, amount}}, "reversal|" + id, std::nullopt));
    tx->reversed = true;
    return id + " reversed: " + to + " \xE2\x86\x92 " + from + " " + to_string(amount) + " (" + from + " " + to_string(ledger.balance(from)) + ", " + to + " " + to_string(ledger.balance(to)) + ")";
  }

  std::string statement(const std::string& user) {
    account(user);
    std::vector<std::string> lines;
    for (const auto& e : ledger.entries(user)) lines.push_back(money(e.amount) + " " + e.txId);
    return user + ": " + (lines.empty() ? "no activity" : join(lines, ", ")) + "; balance " + to_string(ledger.balance(user));
  }

 private:
  std::map<std::string, std::unique_ptr<Account>> accounts;
  Ledger ledger;

  // Same id and same request: report it was applied. Same id, different request: refuse.
  std::optional<std::string> replay(const std::string& id, const std::string& fingerprint) const {
    const Transaction* earlier = ledger.find(id);
    if (earlier == nullptr) return std::nullopt;
    return earlier->fingerprint == fingerprint ? id + ": already applied" : "refused: " + id + " was used for a different request";
  }

  Account& account(const std::string& user) {
    auto it = accounts.find(user);
    if (it == accounts.end()) odyssey::refuse("Unknown wallet " + user);
    return *it->second;
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  WalletService svc;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "open") out.push_back(svc.open(o.str("user"), o.str("kyc")));
    else if (o.op == "kyc") out.push_back(svc.setKyc(o.str("user"), o.str("level")));
    else if (o.op == "topup") out.push_back(svc.topUp(o.str("id"), o.str("user"), o.num("amount"), o.isWhole("amount")));
    else if (o.op == "transfer") out.push_back(svc.transfer(o.str("id"), o.str("from"), o.str("to"), o.num("amount"), o.isWhole("amount"), o.num("day")));
    else if (o.op == "withdraw") out.push_back(svc.withdraw(o.str("id"), o.str("user"), o.num("amount"), o.isWhole("amount")));
    else if (o.op == "reverse") out.push_back(svc.reverse(o.str("id")));
    else if (o.op == "statement") out.push_back(svc.statement(o.str("user")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
