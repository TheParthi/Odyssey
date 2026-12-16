// Planted bug: the daily counter is never added to, so a card can withdraw past the limit in several smaller amounts.
// ATM (lld-11): the reference design in C++.
// The ATM's behaviour depends on its state: idle, card inserted, authenticated.
#include <algorithm>
#include <map>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

const long long DENOMINATIONS[] = {2000, 500, 100};
const int MAX_PIN_TRIES = 3;

const long long DAILY_LIMIT = 20000;

struct Account {
  std::string card;
  std::string pin;
  long long balance;
  bool blocked = false;
  long long withdrawnToday = 0;
};

class BankService {
 public:
  void open(const Account& a) {
    if (accounts.count(a.card) != 0) odyssey::refuse("Card " + a.card + " already exists");
    accounts[a.card] = a;
  }
  void newDay() {
    for (auto& [card, a] : accounts) a.withdrawnToday = 0;
  }
  Account* find(const std::string& card) {
    auto it = accounts.find(card);
    return it == accounts.end() ? nullptr : &it->second;
  }

 private:
  std::map<std::string, Account> accounts;
};

using Plan = std::vector<std::pair<long long, long long>>;  // (note, count), largest note first

class CashDispenser {
 public:
  void load(const odyssey::Op& notes) {
    for (long long d : DENOMINATIONS) {
      std::string key = std::to_string(d);
      long long n = 0;
      if (notes.has(key)) {
        if (!notes.isWhole(key)) odyssey::refuse("Note counts must be whole numbers, not negative");
        n = notes.num(key);
      }
      if (n < 0) odyssey::refuse("Note counts must be whole numbers, not negative");
      count[d] += n;
    }
  }
  // Largest notes first; false when the amount cannot be made from the notes held.
  bool plan(long long amount, Plan& take) {
    long long left = amount;
    for (long long d : DENOMINATIONS) {
      long long n = std::min(left / d, count[d]);
      if (n > 0) take.emplace_back(d, n);
      left -= n * d;
    }
    return left == 0;
  }
  std::string dispense(const Plan& plan) {
    std::string out;
    for (const auto& [d, n] : plan) {
      count[d] -= n;
      out += (out.empty() ? "" : " ") + std::to_string(n) + "×" + std::to_string(d);
    }
    return out;
  }

 private:
  std::map<long long, long long> count;
};

class Atm;

class AtmState {
 public:
  virtual ~AtmState() = default;
  virtual std::string insert(Atm& atm, const std::string& card) = 0;
  virtual std::string pin(Atm& atm, const std::string& pin) = 0;
  virtual std::string withdraw(Atm& atm, long long amount) = 0;
  virtual std::string balance(Atm& atm) = 0;
  virtual std::string eject(Atm& atm) = 0;
};

class IdleState : public AtmState {
 public:
  std::string insert(Atm& atm, const std::string& card) override;
  std::string pin(Atm&, const std::string&) override { return "refused: insert card first"; }
  std::string withdraw(Atm&, long long) override { return "refused: insert card first"; }
  std::string balance(Atm&) override { return "refused: insert card first"; }
  std::string eject(Atm&) override { return "no card"; }
};

class CardInsertedState : public AtmState {
 public:
  std::string insert(Atm&, const std::string&) override { return "refused: card already inserted"; }
  std::string pin(Atm& atm, const std::string& pin) override;
  std::string withdraw(Atm&, long long) override { return "refused: enter PIN first"; }
  std::string balance(Atm&) override { return "refused: enter PIN first"; }
  std::string eject(Atm& atm) override;
};

class AuthenticatedState : public AtmState {
 public:
  std::string insert(Atm&, const std::string&) override { return "refused: card already inserted"; }
  std::string pin(Atm&, const std::string&) override { return "PIN already accepted"; }
  std::string withdraw(Atm& atm, long long amount) override;
  std::string balance(Atm& atm) override;
  std::string eject(Atm& atm) override;
};

IdleState IDLE;
CardInsertedState CARD_IN;
AuthenticatedState AUTHENTICATED;

class Atm {
 public:
  BankService& bank;
  CashDispenser& cash;
  AtmState* state = &IDLE;
  Account* account = nullptr;
  int tries = 0;
  Atm(BankService& b, CashDispenser& c) : bank(b), cash(c) {}
  Account& current() {
    if (account == nullptr) odyssey::refuse("No card in the machine");
    return *account;
  }
  void reset() {
    account = nullptr;
    tries = 0;
    state = &IDLE;
  }
};

std::string IdleState::insert(Atm& atm, const std::string& card) {
  Account* account = atm.bank.find(card);
  if (account == nullptr) return "refused: card not recognised";
  if (account->blocked) return "refused: card blocked";
  atm.account = account;
  atm.tries = 0;
  atm.state = &CARD_IN;
  return "card " + card + " inserted";
}

std::string CardInsertedState::pin(Atm& atm, const std::string& pin) {
  Account& account = atm.current();
  if (pin == account.pin) {
    atm.state = &AUTHENTICATED;
    return "PIN accepted";
  }
  atm.tries += 1;
  if (atm.tries < MAX_PIN_TRIES) return "wrong PIN (" + std::to_string(MAX_PIN_TRIES - atm.tries) + " left)";
  account.blocked = true;
  atm.reset();
  return "card retained";
}

std::string CardInsertedState::eject(Atm& atm) {
  atm.reset();
  return "card ejected";
}

std::string AuthenticatedState::withdraw(Atm& atm, long long amount) {
  if (amount % 100 != 0) return "refused: amount must be a multiple of 100";
  Account& account = atm.current();
  if (amount > account.balance) return "refused: insufficient funds";
  if (account.withdrawnToday + amount > DAILY_LIMIT) return "refused: daily limit, " + std::to_string(DAILY_LIMIT - account.withdrawnToday) + " left today";
  // Plan the notes before touching the balance, so a failure leaves the account unchanged.
  Plan plan;
  if (!atm.cash.plan(amount, plan)) return "refused: cannot dispense " + std::to_string(amount);
  account.balance -= amount;
  return "dispensed " + atm.cash.dispense(plan);
}

std::string AuthenticatedState::balance(Atm& atm) { return "balance " + std::to_string(atm.current().balance); }

std::string AuthenticatedState::eject(Atm& atm) {
  atm.reset();
  return "card ejected";
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  BankService bank;
  CashDispenser cash;
  Atm atm(bank, cash);
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "day") {
      bank.newDay();
      out.push_back("new day");
    } else if (o.op == "load") {
      atm.cash.load(o.obj("notes"));
      out.push_back("cash loaded");
    } else if (o.op == "account") {
      bank.open(Account{o.str("card"), o.str("pin"), o.num("balance")});
      out.push_back("account " + o.str("card"));
    } else if (o.op == "insert") out.push_back(atm.state->insert(atm, o.str("card")));
    else if (o.op == "pin") out.push_back(atm.state->pin(atm, o.str("pin")));
    else if (o.op == "withdraw") {
      if (!o.has("amount") || !o.isWhole("amount") || o.num("amount") <= 0) odyssey::refuse("Amount must be a positive whole number");
      out.push_back(atm.state->withdraw(atm, o.num("amount")));
    } else if (o.op == "balance") out.push_back(atm.state->balance(atm));
    else if (o.op == "eject") out.push_back(atm.state->eject(atm));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
