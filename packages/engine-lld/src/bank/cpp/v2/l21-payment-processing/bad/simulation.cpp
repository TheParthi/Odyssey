// Planted bug: the blocklist check is placed after the cap check, so a flagged customer's oversized payment is refused for the wrong reason.
// Payment Processing (lld-21): the reference design in C++.
// Gateways are pluggable, risk checks form a chain, and an idempotency key never charges twice.
#include <cmath>
#include <functional>
#include <memory>
#include <optional>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::optional;
using std::string;
using std::to_string;

static bool isInteger(double x) { return std::isfinite(x) && x == std::floor(x); }

class Payment {
 public:
  string id;
  string customer;
  long long amount;
  string method;
  optional<string> failure;
  long long refunded = 0;
  string status;
  Payment(string id, string customer, long long amount, string method, optional<string> failure)
      : id(std::move(id)), customer(std::move(customer)), amount(amount), method(std::move(method)), failure(std::move(failure)) {
    status = this->failure ? "failed" : "captured";
  }
  long long refundable() const { return status == "failed" ? 0 : amount - refunded; }
  string describe() const { return !failure ? "captured " + to_string(amount) + " via " + method : "failed (" + *failure + ")"; }
};

/** A payment gateway: charge returns nothing on success, or the decline reason. */
class Gateway {
 public:
  virtual ~Gateway() = default;
  virtual optional<string> charge(const string& customer, long long amount) = 0;
  virtual void refund(const string& customer, long long amount) = 0;
};

class CardGateway : public Gateway {
 public:
  optional<string> charge(const string&, long long amount) override {
    if (amount > 50000) return string("card declined: over limit 50000");
    return std::nullopt;
  }
  void refund(const string&, long long) override {
    // The card network credits the card; nothing to track here.
  }
};

class UpiGateway : public Gateway {
 public:
  optional<string> charge(const string&, long long) override { return std::nullopt; }
  void refund(const string&, long long) override {
    // Credited to the payer's bank account by the network.
  }
};

class WalletGateway : public Gateway {
 public:
  long long topUp(const string& customer, long long amount) {
    long long& b = balance(customer);
    b += amount;
    return b;
  }
  optional<string> charge(const string& customer, long long amount) override {
    long long& b = balance(customer);
    if (b < amount) return "wallet declined: balance " + to_string(b) + " < " + to_string(amount);
    b -= amount;
    return std::nullopt;
  }
  void refund(const string& customer, long long amount) override { topUp(customer, amount); }

 private:
  std::vector<std::pair<string, long long>> balances;
  long long& balance(const string& customer) {
    for (auto& e : balances)
      if (e.first == customer) return e.second;
    balances.emplace_back(customer, 0);
    return balances.back().second;
  }
};

class GatewayRegistry {
 public:
  WalletGateway wallet;
  Gateway& get(const string& method) {
    if (method == "card") return card;
    if (method == "upi") return upi;
    if (method == "wallet") return wallet;
    odyssey::refuse("Unknown method " + method);
  }
  void setDown(const string& method, bool isDown) {
    get(method);
    for (size_t i = 0; i < down.size(); i++)
      if (down[i] == method) {
        if (!isDown) down.erase(down.begin() + static_cast<long>(i));
        return;
      }
    if (isDown) down.push_back(method);
  }
  bool isDown(const string& method) const {
    for (const auto& d : down)
      if (d == method) return true;
    return false;
  }

 private:
  CardGateway card;
  UpiGateway upi;
  std::vector<string> down;
};

struct PaymentRequest {
  string customer;
  long long amount;
};

/** Chain of Responsibility: each check may refuse; otherwise it passes the request on. */
class PaymentCheck {
 public:
  virtual ~PaymentCheck() = default;
  PaymentCheck* then(std::unique_ptr<PaymentCheck> n) {
    next = std::move(n);
    return next.get();
  }
  optional<string> check(const PaymentRequest& req) const {
    optional<string> r = reason(req);
    if (r) return r;
    return next ? next->check(req) : std::nullopt;
  }

 protected:
  virtual optional<string> reason(const PaymentRequest& req) const = 0;

 private:
  std::unique_ptr<PaymentCheck> next;
};

class CapCheck : public PaymentCheck {
 protected:
  optional<string> reason(const PaymentRequest& req) const override {
    if (req.amount > 100000) return to_string(req.amount) + " exceeds the 100000 single-payment cap";
    return std::nullopt;
  }
};

// Refuses payments from flagged customers.
class BlocklistCheck : public PaymentCheck {
 public:
  void flag(const string& customer) { flagged.insert(customer); }

 protected:
  optional<string> reason(const PaymentRequest& req) const override {
    if (flagged.count(req.customer)) return req.customer + " is blocked";
    return std::nullopt;
  }

 private:
  std::set<string> flagged;
};

class VelocityCheck : public PaymentCheck {
 public:
  explicit VelocityCheck(std::function<long long(const string&)> attempts) : attempts(std::move(attempts)) {}

 protected:
  optional<string> reason(const PaymentRequest& req) const override {
    if (attempts(req.customer) >= 3) return req.customer + " reached 3 payment attempts";
    return std::nullopt;
  }

 private:
  std::function<long long(const string&)> attempts;
};

/** What an idempotency key was first used for. */
struct KeyRecord {
  string key;
  string fingerprint;
  Payment* payment;
};

class PaymentProcessor {
 public:
  explicit PaymentProcessor(GatewayRegistry& gateways) : gateways(gateways) {
    auto block = std::make_unique<BlocklistCheck>();
    blocklist = block.get();
    checks = std::make_unique<CapCheck>();
    checks->then(std::move(block))->then(std::make_unique<VelocityCheck>([this](const string& c) {
      long long n = 0;
      for (const auto& p : payments)
        if (p->customer == c) n++;
      return n;
    }));
  }

  string pay(const string& key, const string& customer, double amountD, const string& method) {
    if (!isInteger(amountD) || amountD < 1) odyssey::refuse("Amount must be a positive whole number");
    long long amount = static_cast<long long>(amountD);
    Gateway& gateway = gateways.get(method);
    string fingerprint = customer + "|" + to_string(amount) + "|" + method;
    for (const auto& earlier : keys) {
      if (earlier.key != key) continue;
      if (earlier.fingerprint != fingerprint) return "refused: key " + key + " was used for a different payment";
      return earlier.payment->id + ": replay — " + earlier.payment->describe();
    }
    optional<string> refusal = checks->check(PaymentRequest{customer, amount});
    if (refusal) return "refused: " + *refusal;
    optional<string> failure = gateways.isDown(method) ? optional<string>(method + " unavailable") : gateway.charge(customer, amount);
    payments.push_back(std::make_unique<Payment>("P" + to_string(payments.size() + 1), customer, amount, method, failure));
    Payment* payment = payments.back().get();
    keys.push_back(KeyRecord{key, fingerprint, payment});
    return payment->id + ": " + payment->describe();
  }

  string refund(const string& id, double amountD) {
    if (!isInteger(amountD) || amountD < 1) odyssey::refuse("Amount must be a positive whole number");
    long long amount = static_cast<long long>(amountD);
    Payment& p = find(id);
    if (p.status == "failed") return "refused: " + id + " was not captured";
    if (amount > p.refundable()) return "refused: " + id + " has only " + to_string(p.refundable()) + " refundable";
    gateways.get(p.method).refund(p.customer, amount);
    p.refunded += amount;
    long long left = p.refundable();
    p.status = left == 0 ? "refunded" : "partially refunded";
    return id + ": refunded " + to_string(amount) + " (" + (left == 0 ? string("fully refunded") : to_string(left) + " left") + ")";
  }

  string status(const string& id) {
    Payment& p = find(id);
    if (p.failure) return id + ": failed — " + *p.failure;
    return id + ": " + p.status + " — captured " + to_string(p.amount) + ", refunded " + to_string(p.refunded);
  }

  string flag(const string& customer, bool isText) {
    if (!isText || customer.empty()) odyssey::refuse("Name the customer to flag");
    blocklist->flag(customer);
    return customer + " flagged";
  }

 private:
  GatewayRegistry& gateways;
  std::vector<std::unique_ptr<Payment>> payments;
  std::vector<KeyRecord> keys;
  std::unique_ptr<PaymentCheck> checks;
  BlocklistCheck* blocklist = nullptr;

  Payment& find(const string& id) {
    for (auto& p : payments)
      if (p->id == id) return *p;
    odyssey::refuse("Unknown payment " + id);
  }
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  GatewayRegistry gateways;
  PaymentProcessor processor(gateways);
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "wallet") {
      double amount = o.dbl("amount");
      if (!isInteger(amount) || amount < 0) odyssey::refuse("Top-up must be a whole number of at least 0");
      out.push_back(o.str("customer") + " wallet " + to_string(gateways.wallet.topUp(o.str("customer"), static_cast<long long>(amount))));
    } else if (o.op == "outage") {
      gateways.setDown(o.str("method"), o.boolean("down"));
      out.push_back(o.str("method") + " " + (o.boolean("down") ? "down" : "up"));
    } else if (o.op == "flag") {
      const odyssey::Value* c = o.raw("customer");
      out.push_back(processor.flag(c != nullptr && c->kind == odyssey::Value::Str ? c->s : "", c != nullptr && c->kind == odyssey::Value::Str));
    } else if (o.op == "pay") out.push_back(processor.pay(o.str("key"), o.str("customer"), o.dbl("amount"), o.str("method")));
    else if (o.op == "refund") out.push_back(processor.refund(o.str("payment"), o.dbl("amount")));
    else if (o.op == "status") out.push_back(processor.status(o.str("payment")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
