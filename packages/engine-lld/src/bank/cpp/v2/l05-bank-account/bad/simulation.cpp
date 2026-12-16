// Planted bug: every account is given the premium 1000 overdraft, not only premium ones.
// Bank Account (lld-05): the reference design in C++.
// Money moves only as balanced ledger transactions; balances are sums of entries.
#include <cmath>
#include <functional>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

// The bank's own side of cash moving in and out. It may go negative; customer accounts may not.
const std::string CASH = "__cash__";

struct Entry {
  std::string account;
  long long amount;
};

struct Transaction {
  bool reversed = false;
  std::string id;
  std::string label;
  std::vector<Entry> legs;
};

// What posting gives back: the new transaction, or the refusal text when an account would go below zero.
struct PostResult {
  Transaction* tx;
  std::string refused;
};

class Ledger {
 public:
  long long balance(const std::string& account) const {
    long long sum = 0;
    for (const auto& tx : txs)
      for (const Entry& e : tx->legs)
        if (e.account == account) sum += e.amount;
    return sum;
  }
  // Posts a balanced transaction, or refuses it if any customer account would go below zero.
  PostResult post(const std::string& label, const std::vector<Entry>& legs, const std::function<long long(const std::string&)>& minimum) {
    long long total = 0;
    for (const Entry& e : legs) total += e.amount;
    if (total != 0) odyssey::refuse("Transaction legs must sum to zero");
    for (const Entry& e : legs) {
      long long after = balance(e.account) + e.amount;
      if (e.account != CASH && after < minimum(e.account)) return PostResult{nullptr, "refused: " + e.account + " has " + std::to_string(balance(e.account)) + ", needs " + std::to_string(-e.amount)};
    }
    auto tx = std::make_unique<Transaction>();
    tx->id = "tx" + std::to_string(next++);
    tx->label = label;
    tx->legs = legs;
    txs.push_back(std::move(tx));
    return PostResult{txs.back().get(), ""};
  }
  Transaction& find(const std::string& id) {
    for (auto& tx : txs)
      if (tx->id == id) return *tx;
    odyssey::refuse("Unknown transaction " + id);
  }
  long long total() const {
    long long sum = 0;
    for (const auto& tx : txs)
      for (const Entry& e : tx->legs) sum += e.amount;
    return sum;
  }

 private:
  std::vector<std::unique_ptr<Transaction>> txs;  // in posting order, like the JS Map
  long long next = 1;
};

struct Account {
  std::string id;
  long long overdraft;
};

// Labels only show valid (whole) amounts; a fraction is refused before the label is used.
std::string fmt(double amount) {
  if (amount == std::floor(amount)) return std::to_string(static_cast<long long>(amount));
  return std::to_string(amount);
}

class Bank {
 public:
  std::string open(const std::string& id, bool premium) {
    if (accounts.count(id)) odyssey::refuse("Account " + id + " already exists");
    accounts.emplace(id, Account{id, 1000LL});
    return premium ? "opened " + id + " (premium, overdraft 1000)" : "opened " + id;
  }
  std::string deposit(const std::string& id, double amount) { return move("deposit " + fmt(amount) + " to " + id, CASH, known(id), amount); }
  std::string withdraw(const std::string& id, double amount) { return move("withdraw " + fmt(amount) + " from " + id, known(id), CASH, amount); }
  std::string transfer(const std::string& from, const std::string& to, double amount) {
    return move("transfer " + fmt(amount) + " " + from + "\xE2\x86\x92" + to, known(from), known(to), amount);
  }
  std::string reverse(const std::string& txId) {
    Transaction& original = ledger.find(txId);
    if (original.reversed) return "refused: " + txId + " already reversed";
    std::vector<Entry> legs;
    for (const Entry& e : original.legs) legs.push_back(Entry{e.account, -e.amount});
    PostResult result = ledger.post("reversal of " + txId, legs, [this](const std::string& a) { return minimum(a); });
    if (result.tx == nullptr) return result.refused;
    original.reversed = true;
    return result.tx->id + ": " + result.tx->label;
  }
  std::string balance(const std::string& id) { return id + " balance " + std::to_string(ledger.balance(known(id))); }
  std::string audit() const { return ledger.total() == 0 ? "ledger balanced" : "LEDGER OUT OF BALANCE"; }

  long long minimum(const std::string& id) const { return -accounts.at(id).overdraft; }

 private:
  std::map<std::string, Account> accounts;
  Ledger ledger;

  std::string move(const std::string& label, const std::string& from, const std::string& to, double amount) {
    if (amount != std::floor(amount) || amount <= 0) odyssey::refuse("Amount must be a positive whole number");
    long long whole = static_cast<long long>(amount);
    PostResult result = ledger.post(label, {Entry{from, -whole}, Entry{to, whole}}, [this](const std::string& a) { return minimum(a); });
    return result.tx == nullptr ? result.refused : result.tx->id + ": " + result.tx->label;
  }
  std::string known(const std::string& id) const {
    if (!accounts.count(id)) odyssey::refuse("Unknown account " + id);
    return id;
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  Bank bank;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "open") out.push_back(bank.open(o.str("id"), o.has("premium") && o.boolean("premium")));
    else if (o.op == "deposit") out.push_back(bank.deposit(o.str("id"), o.dbl("amount")));
    else if (o.op == "withdraw") out.push_back(bank.withdraw(o.str("id"), o.dbl("amount")));
    else if (o.op == "transfer") out.push_back(bank.transfer(o.str("from"), o.str("to"), o.dbl("amount")));
    else if (o.op == "reverse") out.push_back(bank.reverse(o.str("tx")));
    else if (o.op == "balance") out.push_back(bank.balance(o.str("id")));
    else if (o.op == "audit") out.push_back(bank.audit());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
