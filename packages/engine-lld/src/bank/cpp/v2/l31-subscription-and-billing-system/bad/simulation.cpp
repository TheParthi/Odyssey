// Planted bug: a trial upgrade is stored as a pending plan change instead of switching now, so the trial-end invoice reads as a later plan move.
// Subscription and Billing System (lld-31): the reference design in C++.
#include <algorithm>
#include <cmath>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

const long long PERIOD = 30;

// Math.round in JavaScript: halves go up.
long long jsRound(double x) { return static_cast<long long>(std::floor(x + 0.5)); }

std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t k = 0; k < parts.size(); k++) out += (k ? sep : "") + parts[k];
  return out;
}

struct Plan {
  std::string id;
  long long price;
  bool costsMoreThan(const Plan& other) const { return price > other.price; }
};

struct Coupon {
  std::string code;
  long long percent;
  long long cycles;
  long long apply(long long amount) const { return jsRound(static_cast<double>(amount * (100 - percent)) / 100); }
};

struct Subscription {
  const Plan* pendingPlan = nullptr;
  bool cancelAtEnd = false;
  // Plans can change while active and, since v2, during a trial.
  bool canUpgrade() const { return status == "active" || status == "trialing"; }
  long long failures = 0;
  long long nextRetry = 0;
  long long due = 0;
  std::string id;
  std::string customer;
  const Plan* plan;
  const Coupon* coupon;
  std::string status;
  // The next renewal day. While past due it stays on the missed renewal so the cycle does not drift.
  long long periodEnd;
  long long couponLeft;
  Subscription(std::string i, std::string c, const Plan* p, long long start, long long trialDays, const Coupon* cp)
      : id(std::move(i)), customer(std::move(c)), plan(p), coupon(cp) {
    status = trialDays > 0 ? "trialing" : "active";
    periodEnd = start + (trialDays > 0 ? trialDays : PERIOD);
    couponLeft = cp == nullptr ? 0 : cp->cycles;
  }
  // What the next period costs, with the coupon if it still has cycles left.
  long long price() const { return coupon != nullptr && couponLeft > 0 ? coupon->apply(plan->price) : plan->price; }
  std::string couponNote() const {
    return coupon != nullptr && couponLeft > 0 ? " (" + coupon->code + " " + to_string(coupon->percent) + "%)" : "";
  }
};

class PaymentGateway {
 public:
  virtual ~PaymentGateway() = default;
  virtual bool charge(const std::string& customer, long long amount) = 0;
};

class CardsOnFile : public PaymentGateway {
 public:
  void set(const std::string& customer, bool works) { working[customer] = works; }
  // A simulated card either works or declines, whatever the amount.
  bool charge(const std::string& customer, long long) override {
    auto it = working.find(customer);
    return it == working.end() ? true : it->second;
  }

 private:
  std::map<std::string, bool> working;
};

// The prorated charge for the new plan and credit for the old one.
struct Proration {
  long long charge;
  long long credit;
};

class ProrationPolicy {
 public:
  virtual ~ProrationPolicy() = default;
  virtual Proration prorate(long long oldPrice, long long newPrice, long long daysLeft) const = 0;
};

class DailyProration : public ProrationPolicy {
 public:
  Proration prorate(long long oldPrice, long long newPrice, long long daysLeft) const override {
    return {jsRound(static_cast<double>(newPrice * daysLeft) / PERIOD), jsRound(static_cast<double>(oldPrice * daysLeft) / PERIOD)};
  }
};

class DunningPolicy {
 public:
  virtual ~DunningPolicy() = default;
  virtual long long nextRetry(long long day) const = 0;
  virtual bool exhausted(long long failures) const = 0;
};

class FixedRetries : public DunningPolicy {
 public:
  FixedRetries(long long e, long long m) : every(e), max(m) {}
  long long nextRetry(long long day) const override { return day + every; }
  bool exhausted(long long failures) const override { return failures >= max; }

 private:
  long long every;
  long long max;
};

// The next thing due: a subscription and the day.
struct BillingEvent {
  Subscription* sub;
  long long day;
};

class BillingService {
 public:
  CardsOnFile& cards;
  BillingService(CardsOnFile& c, const ProrationPolicy& p, const DunningPolicy& d) : cards(c), proration(p), dunning(d) {}

  std::string addPlan(const Plan& p, bool whole) {
    if (!whole || p.price < 1) odyssey::refuse("Price must be a positive whole number");
    arena.push_back(std::make_shared<Plan>(p));
    plans[p.id] = std::static_pointer_cast<Plan>(arena.back());
    return "plan " + p.id + ": " + to_string(p.price) + " per " + to_string(PERIOD) + " days";
  }

  std::string addCoupon(const Coupon& c, bool whole) {
    if (!whole || c.percent < 1 || c.percent > 100) odyssey::refuse("Percent must be 1 to 100");
    arena.push_back(std::make_shared<Coupon>(c));
    coupons[c.code] = std::static_pointer_cast<Coupon>(arena.back());
    return "coupon " + c.code + ": " + to_string(c.percent) + "% off for " + to_string(c.cycles) + " cycles";
  }

  std::string subscribe(const std::string& id, const std::string& customer, const std::string& planId, long long day, bool wholeDay, long long trialDays, const std::optional<std::string>& code) {
    at(day, wholeDay, false);
    for (const auto& s : subs) if (s->id == id) odyssey::refuse("Duplicate subscription " + id);
    const Coupon* coupon = nullptr;
    if (code) {
      auto it = coupons.find(*code);
      if (it == coupons.end()) odyssey::refuse("Unknown coupon " + *code);
      coupon = it->second.get();
    }
    auto s = std::make_unique<Subscription>(id, customer, &plan(planId), day, trialDays, coupon);
    if (s->status == "trialing") {
      std::string line = id + ": " + customer + " on " + planId + ", trial until day " + to_string(s->periodEnd);
      subs.push_back(std::move(s));
      return line;
    }
    long long amount = s->price();
    std::string note = s->couponNote();
    if (!cards.charge(customer, amount)) return "refused: first payment of " + to_string(amount) + " declined";
    s->couponLeft = std::max(0LL, s->couponLeft - 1);
    std::string line = id + ": " + customer + " on " + planId + ", invoice " + to_string(amount) + " paid" + note + ", renews day " + to_string(s->periodEnd);
    subs.push_back(std::move(s));
    return line;
  }

  std::string upgrade(const std::string& id, const std::string& planId, long long day, bool wholeDay) {
    at(day, wholeDay, false);
    Subscription& s = sub(id);
    const Plan& next = plan(planId);
    if (!s.canUpgrade()) return "refused: " + id + " is " + s.status;
    if (!next.costsMoreThan(*s.plan)) return "refused: " + planId + " is not an upgrade from " + s.plan->id + "; use downgrade";
    if (s.status == "trialing") {
      // Nothing has been paid yet, so there is nothing to prorate.
      std::string was = s.plan->id;
      s.pendingPlan = &next;
      return id + ": " + was + " → " + planId + " on day " + std::to_string(day) + ", no charge during trial";
    }
    Proration p = proration.prorate(s.plan->price, next.price, s.periodEnd - day);
    long long net = p.charge - p.credit;
    if (!cards.charge(s.customer, net)) return "refused: prorated charge of " + to_string(net) + " declined";
    std::string from = s.plan->id;
    s.plan = &next;
    return id + ": " + from + " \xE2\x86\x92 " + planId + " on day " + to_string(day) + ", prorated charge " + to_string(net) + " (" + to_string(p.charge) + " \xE2\x88\x92 " + to_string(p.credit) + " credit)";
  }

  std::string downgrade(const std::string& id, const std::string& planId, long long day, bool wholeDay) {
    at(day, wholeDay, false);
    Subscription& s = sub(id);
    const Plan& next = plan(planId);
    if (s.status != "active") return "refused: " + id + " is " + s.status;
    if (!s.plan->costsMoreThan(next)) return "refused: " + planId + " is not a downgrade from " + s.plan->id;
    // Downgrades wait for the renewal: the customer already paid for this period.
    s.pendingPlan = &next;
    return id + ": moves to " + planId + " on day " + to_string(s.periodEnd);
  }

  std::string cancel(const std::string& id, long long day, bool wholeDay) {
    at(day, wholeDay, false);
    Subscription& s = sub(id);
    if (!s.canUpgrade()) return "refused: " + id + " is " + s.status;
    s.cancelAtEnd = true;
    return id + " cancels at day " + to_string(s.periodEnd);
  }

  std::string reactivate(const std::string& id, long long day, bool wholeDay) {
    at(day, wholeDay, false);
    Subscription& s = sub(id);
    if (s.status != "suspended") return "refused: " + id + " is " + s.status;
    if (!cards.charge(s.customer, s.due)) return "refused: payment of " + to_string(s.due) + " declined";
    s.status = "active";
    s.periodEnd = day + PERIOD;
    return id + " reactivated on day " + to_string(day) + ": paid " + to_string(s.due) + ", renews day " + to_string(s.periodEnd);
  }

  std::string advance(long long day, bool wholeDay) {
    at(day, wholeDay, true);
    std::vector<std::string> out;
    for (std::optional<BillingEvent> e = nextEvent(day); e; e = nextEvent(day)) out.push_back("day " + to_string(e->day) + ": " + process(*e->sub, e->day));
    return out.empty() ? "nothing due" : join(out, " | ");
  }

 private:
  // A plan or coupon replaced under the same name stays alive for the subscriptions that use it.
  std::vector<std::shared_ptr<void>> arena;
  std::map<std::string, std::shared_ptr<Plan>> plans;
  std::map<std::string, std::shared_ptr<Coupon>> coupons;
  std::vector<std::unique_ptr<Subscription>> subs;
  long long clock = 0;
  const ProrationPolicy& proration;
  const DunningPolicy& dunning;

  std::optional<BillingEvent> nextEvent(long long limit) {
    std::optional<BillingEvent> best;
    for (const auto& s : subs) {
      std::optional<long long> d;
      if (s->status == "past_due") d = s->nextRetry;
      else if (s->status == "active" || s->status == "trialing") d = s->periodEnd;
      if (d && *d <= limit && (!best || *d < best->day)) best = BillingEvent{s.get(), *d};
    }
    return best;
  }

  std::string process(Subscription& s, long long day) {
    if (s.status == "past_due") {
      s.failures += 1;
      if (cards.charge(s.customer, s.due)) {
        s.status = "active";
        s.periodEnd += PERIOD;
        return s.id + " retry " + to_string(s.failures) + " paid; renews day " + to_string(s.periodEnd);
      }
      if (dunning.exhausted(s.failures)) {
        s.status = "suspended";
        return s.id + " retry " + to_string(s.failures) + " failed; suspended";
      }
      s.nextRetry = dunning.nextRetry(day);
      return s.id + " retry " + to_string(s.failures) + " failed; retry day " + to_string(s.nextRetry);
    }
    if (s.cancelAtEnd) {
      s.status = "cancelled";
      return s.id + " cancelled";
    }
    std::string head;
    if (s.pendingPlan != nullptr) {
      s.plan = s.pendingPlan;
      s.pendingPlan = nullptr;
      head = "now " + s.plan->id + "; ";
    }
    std::string what = s.status == "trialing" ? "trial ended; invoice" : "renewal";
    long long amount = s.price();
    std::string note = s.couponNote();
    if (cards.charge(s.customer, amount)) {
      s.status = "active";
      s.couponLeft = std::max(0LL, s.couponLeft - 1);
      s.periodEnd += PERIOD;
      return s.id + " " + head + what + " " + to_string(amount) + " paid" + note;
    }
    s.status = "past_due";
    s.failures = 0;
    s.due = amount;
    s.nextRetry = dunning.nextRetry(day);
    return s.id + " " + head + what + " " + to_string(amount) + " failed; retry day " + to_string(s.nextRetry);
  }

  // Every dated operation moves the clock forward; renewals due before it must have been processed.
  void at(long long day, bool whole, bool advancing) {
    if (!whole || day < clock) odyssey::refuse("Days must not go backwards");
    if (!advancing && nextEvent(day - 1)) odyssey::refuse("Advance first: billing events are due before day " + to_string(day));
    clock = day;
  }

  const Plan& plan(const std::string& id) {
    auto it = plans.find(id);
    if (it == plans.end()) odyssey::refuse("Unknown plan " + id);
    return *it->second;
  }

  Subscription& sub(const std::string& id) {
    for (const auto& s : subs) if (s->id == id) return *s;
    odyssey::refuse("Unknown subscription " + id);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  CardsOnFile cards;
  DailyProration proration;
  FixedRetries dunning(3, 2);
  BillingService svc(cards, proration, dunning);
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "plan") out.push_back(svc.addPlan(Plan{o.str("id"), o.num("price")}, o.isWhole("price")));
    else if (o.op == "coupon") out.push_back(svc.addCoupon(Coupon{o.str("code"), o.num("percent"), o.num("cycles")}, o.isWhole("percent")));
    else if (o.op == "card") {
      bool works = o.boolean("works");
      svc.cards.set(o.str("customer"), works);
      out.push_back(o.str("customer") + " card " + (works ? "works" : "declines"));
    } else if (o.op == "subscribe") {
      std::optional<std::string> code;
      if (o.has("coupon")) code = o.str("coupon");
      out.push_back(svc.subscribe(o.str("sub"), o.str("customer"), o.str("plan"), o.num("day"), o.isWhole("day"), o.num("trialDays"), code));
    } else if (o.op == "upgrade") out.push_back(svc.upgrade(o.str("sub"), o.str("plan"), o.num("day"), o.isWhole("day")));
    else if (o.op == "downgrade") out.push_back(svc.downgrade(o.str("sub"), o.str("plan"), o.num("day"), o.isWhole("day")));
    else if (o.op == "cancel") out.push_back(svc.cancel(o.str("sub"), o.num("day"), o.isWhole("day")));
    else if (o.op == "reactivate") out.push_back(svc.reactivate(o.str("sub"), o.num("day"), o.isWhole("day")));
    else if (o.op == "advance") out.push_back(svc.advance(o.num("day"), o.isWhole("day")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
