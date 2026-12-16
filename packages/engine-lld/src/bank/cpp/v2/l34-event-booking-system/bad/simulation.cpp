// Planted bug: the demand check looks only at tickets issued before the hold, so a multi-ticket hold that crosses 80% pays the old price for all of it.
// Event Booking System (lld-34): the reference design in C++.
#include <cmath>
#include <deque>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

const long long HOLD_MINUTES = 10;
const long long PER_CUSTOMER = 4;

static std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

struct TypeSpec {
  std::string name;
  long long capacity, early, earlyPrice, price;
};

class EventListing;
class TicketType;

class Hold {
 public:
  std::string state = "held";
  long long amount = 0;
  long long until = 0;
  std::string id, customer;
  EventListing* event;
  TicketType* type;
  long long qty;
  Hold(std::string id_, std::string customer_, EventListing* e, TicketType* t, long long q)
      : id(std::move(id_)), customer(std::move(customer_)), event(e), type(t), qty(q) {}
  bool counts() const { return state == "held" || state == "paid" || state == "waitlisted"; }
};

class TicketType {
 public:
  // Tickets held or paid. Held tickets count, so two buyers can never pay for the same seat.
  long long issued = 0;
  std::deque<Hold*> waitlist;
  TypeSpec spec;
  explicit TicketType(TypeSpec s) : spec(std::move(s)) {}
  long long available() const { return spec.capacity - issued; }
};

// What a hold of qty tickets of a type costs.
class PricingPolicy {
 public:
  virtual ~PricingPolicy() = default;
  virtual long long price(const TicketType& type, long long qty) const = 0;
};

class EarlyBirdPricing : public PricingPolicy {
 public:
  long long price(const TicketType& type, long long qty) const override {
    long long total = 0;
    for (long long i = 0; i < qty; i += 1) total += type.issued + i < type.spec.early ? type.spec.earlyPrice : type.spec.price;
    return total;
  }
};

// Once 80% of a type is issued, each further ticket costs 10% more (rounded) than the inner pricing says.
class DemandPricing : public PricingPolicy {
 public:
  explicit DemandPricing(std::unique_ptr<PricingPolicy> inner) : inner(std::move(inner)) {}
  long long price(const TicketType& type, long long qty) const override {
    long long total = 0;
    for (long long i = 0; i < qty; i += 1) {
      TicketType probe(type.spec);
      probe.issued = type.issued + i;
      long long base = inner->price(probe, 1);
      total += type.issued * 5 >= type.spec.capacity * 4 ? static_cast<long long>(std::floor(static_cast<double>(base) * 1.1 + 0.5)) : base;
    }
    return total;
  }

 private:
  std::unique_ptr<PricingPolicy> inner;
};

class PercentFee {
 public:
  long long percent;
  explicit PercentFee(long long p) : percent(p) {}
  long long refund(long long amount) const { return amount * (100 - percent) / 100; }
};

class EventListing {
 public:
  bool cancelled = false;
  // Insertion-ordered: the event summary lists types in the order given.
  std::vector<std::unique_ptr<TicketType>> types;
  std::string id;
  EventListing(std::string id_, const std::vector<odyssey::Op>& specs) : id(std::move(id_)) {
    for (const odyssey::Op& s : specs) {
      for (const char* k : {"capacity", "early", "earlyPrice", "price"}) {
        const odyssey::Value* v = s.raw(k);
        if (v == nullptr || v->kind != odyssey::Value::Int || v->i < 0) odyssey::refuse("Capacities and prices must be whole numbers");
      }
      if (s.num("early") > s.num("capacity")) odyssey::refuse("Early-bird tickets cannot exceed capacity");
      std::string name = s.str("name");
      TicketType* existing = find(name);
      TypeSpec spec{name, s.num("capacity"), s.num("early"), s.num("earlyPrice"), s.num("price")};
      if (existing != nullptr) *existing = TicketType(spec);
      else types.push_back(std::make_unique<TicketType>(spec));
    }
  }
  TicketType* find(const std::string& name) {
    for (auto& t : types) if (t->spec.name == name) return t.get();
    return nullptr;
  }
  TicketType& type(const std::string& name) {
    TicketType* t = find(name);
    if (t == nullptr) odyssey::refuse("Unknown ticket type " + name + " for " + id);
    return *t;
  }
};

class BookingService {
 public:
  std::vector<std::unique_ptr<EventListing>> events;
  std::vector<std::unique_ptr<Hold>> holds;
  long long clock = 0;
  std::unique_ptr<PricingPolicy> pricing;
  PercentFee refunds;
  BookingService(std::unique_ptr<PricingPolicy> p, PercentFee r) : pricing(std::move(p)), refunds(r) {}

  std::string addEvent(std::unique_ptr<EventListing> e) {
    if (findEvent(e->id) != nullptr) odyssey::refuse("Duplicate event " + e->id);
    std::vector<std::string> parts;
    for (auto& t : e->types) {
      const TypeSpec& s = t->spec;
      parts.push_back(s.name + " " + to_string(s.capacity) + " (" + (s.early > 0 ? "first " + to_string(s.early) + " at " + to_string(s.earlyPrice) + ", then " + to_string(s.price) : to_string(s.price)) + ")");
    }
    std::string id = e->id;
    events.push_back(std::move(e));
    return id + ": " + join(parts, ", ");
  }

  std::string hold(const std::string& id, const std::string& customer, const std::string& eventId, const std::string& typeName, long long qty, bool qtyWhole, long long at, bool atWhole) {
    advance(at, atWhole);
    for (auto& h : holds) if (h->id == id) odyssey::refuse("Duplicate hold " + id);
    if (!qtyWhole || qty < 1) odyssey::refuse("Quantity must be a positive whole number");
    EventListing& e = event(eventId);
    TicketType& ty = e.type(typeName);
    if (e.cancelled) return "refused: " + eventId + " is cancelled";
    long long has = 0;
    for (auto& h : holds) if (h->customer == customer && h->type == &ty && h->counts()) has += h->qty;
    if (has + qty > PER_CUSTOMER) return "refused: " + customer + " may have at most " + to_string(PER_CUSTOMER) + " " + typeName + " tickets for " + eventId + " (has " + to_string(has) + ")";
    holds.push_back(std::make_unique<Hold>(id, customer, &e, &ty, qty));
    Hold* h = holds.back().get();
    // Strict FIFO: if anyone is already waiting, newcomers queue behind them even when a few tickets are free.
    if (!ty.waitlist.empty() || ty.available() < qty) {
      h->state = "waitlisted";
      ty.waitlist.push_back(h);
      return id + ": " + customer + " waitlisted for " + to_string(qty) + " " + typeName + " (position " + to_string(ty.waitlist.size()) + ")";
    }
    grant(*h, at);
    return id + ": " + customer + " holds " + to_string(qty) + " " + typeName + " for " + to_string(h->amount) + " until " + to_string(h->until);
  }

  std::string pay(const std::string& id, long long at, bool atWhole) {
    advance(at, atWhole);
    Hold& h = find(id);
    if (h.state != "held") return "refused: " + id + " is " + h.state;
    if (at >= h.until) return "refused: " + id + " expired at " + to_string(h.until);
    h.state = "paid";
    return id + " paid " + to_string(h.amount);
  }

  std::string refund(const std::string& id, long long at, bool atWhole) {
    advance(at, atWhole);
    Hold& h = find(id);
    if (h.state != "paid") return "refused: " + id + " is not paid";
    h.state = "refunded";
    h.type->issued -= h.qty;
    long long back = refunds.refund(h.amount);
    long long fee = h.amount - back == 0 ? 0 : static_cast<long long>(std::floor(static_cast<double>((h.amount - back) * 100) / static_cast<double>(h.amount) + 0.5));
    std::vector<std::string> parts{id + " refunded " + to_string(back) + " (" + to_string(fee) + "% fee)"};
    for (auto& p : promote(*h.type, at)) parts.push_back(p);
    return join(parts, " | ");
  }

  std::string tick(long long at, bool atWhole) {
    advance(at, atWhole);
    std::vector<std::string> out;
    std::vector<Hold*> due;
    for (auto& x : holds) if (x->state == "held" && x->until <= at) due.push_back(x.get());
    for (Hold* h : due) {
      h->state = "expired";
      h->type->issued -= h->qty;
      out.push_back(h->id + " expired: " + to_string(h->qty) + " " + h->type->spec.name + " released");
      for (auto& p : promote(*h->type, at)) out.push_back(p);
    }
    return out.empty() ? "nothing expired" : join(out, " | ");
  }

  std::string cancelEvent(const std::string& eventId, long long at, bool atWhole) {
    advance(at, atWhole);
    EventListing& e = event(eventId);
    if (e.cancelled) return "refused: " + eventId + " is already cancelled";
    e.cancelled = true;
    long long count = 0, total = 0;
    for (auto& h : holds) {
      if (h->event != &e) continue;
      if (h->state == "paid") {
        count += 1;
        total += h->amount;
        h->state = "refunded";
      } else if (h->state == "held" || h->state == "waitlisted") h->state = "cancelled";
    }
    // The organiser cancelled, so buyers get everything back: no fee.
    return eventId + " cancelled: " + to_string(count) + " booking" + (count == 1 ? "" : "s") + " refunded in full (" + to_string(total) + ")";
  }

  /** Released tickets go to the head of the waitlist, in order, while the head's request fits. */
  std::vector<std::string> promote(TicketType& ty, long long at) {
    std::vector<std::string> out;
    while (!ty.waitlist.empty() && ty.waitlist.front()->qty <= ty.available()) {
      Hold* head = ty.waitlist.front();
      ty.waitlist.pop_front();
      grant(*head, at);
      out.push_back(head->id + ": " + head->customer + " now holds " + to_string(head->qty) + " " + ty.spec.name + " for " + to_string(head->amount) + " until " + to_string(head->until));
    }
    return out;
  }

  void grant(Hold& h, long long at) {
    h.amount = pricing->price(*h.type, h.qty);
    h.type->issued += h.qty;
    h.state = "held";
    h.until = at + HOLD_MINUTES;
  }

  void advance(long long at, bool atWhole) {
    if (!atWhole || at < clock) odyssey::refuse("Time must not go backwards");
    clock = at;
  }

  EventListing* findEvent(const std::string& id) {
    for (auto& e : events) if (e->id == id) return e.get();
    return nullptr;
  }
  EventListing& event(const std::string& id) {
    EventListing* e = findEvent(id);
    if (e == nullptr) odyssey::refuse("Unknown event " + id);
    return *e;
  }
  Hold& find(const std::string& id) {
    for (auto& x : holds) if (x->id == id) return *x;
    odyssey::refuse("Unknown hold " + id);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  BookingService svc(std::make_unique<DemandPricing>(std::make_unique<EarlyBirdPricing>()), PercentFee(10));
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "event") out.push_back(svc.addEvent(std::make_unique<EventListing>(o.str("id"), o.objs("types"))));
    else if (o.op == "hold") out.push_back(svc.hold(o.str("hold"), o.str("customer"), o.str("event"), o.str("type"), o.num("qty"), o.isWhole("qty"), o.num("at"), o.isWhole("at")));
    else if (o.op == "pay") out.push_back(svc.pay(o.str("hold"), o.num("at"), o.isWhole("at")));
    else if (o.op == "refund") out.push_back(svc.refund(o.str("hold"), o.num("at"), o.isWhole("at")));
    else if (o.op == "tick") out.push_back(svc.tick(o.num("at"), o.isWhole("at")));
    else if (o.op == "cancelEvent") out.push_back(svc.cancelEvent(o.str("event"), o.num("at"), o.isWhole("at")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
