// Planted bug: every order gets the premium 30-day policy, so ordinary customers can return after their 7 days.
// Order Management System (lld-32): the reference design in C++.
#include <algorithm>
#include <climits>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t k = 0; k < parts.size(); k++) out += (k ? sep : "") + parts[k];
  return out;
}

struct StockItem {
  long long reserved = 0;
  std::string sku;
  long long onHand;
  long long price;
  StockItem(std::string s, long long h, long long p) : sku(std::move(s)), onHand(h), price(p) {}
  long long available() const { return onHand - reserved; }
};

class Inventory {
 public:
  StockItem& add(const std::string& sku, long long qty, long long price) {
    if (items.count(sku)) odyssey::refuse("Duplicate SKU " + sku);
    items[sku] = std::make_unique<StockItem>(sku, qty, price);
    return *items[sku];
  }
  StockItem& get(const std::string& sku) {
    auto it = items.find(sku);
    if (it == items.end()) odyssey::refuse("Unknown SKU " + sku);
    return *it->second;
  }

 private:
  std::map<std::string, std::unique_ptr<StockItem>> items;
};

struct OrderLine {
  long long shipped = 0;
  long long cancelled = 0;
  long long delivered = 0;
  long long returned = 0;
  StockItem* item;
  long long ordered;
  OrderLine(StockItem* i, long long o) : item(i), ordered(o) {}
  // Units still waiting to ship.
  long long open() const { return ordered - cancelled - shipped; }
};

// Money for one order. Invariants: captured + released <= authorised; refunded <= captured.
struct PaymentRecord {
  long long captured = 0;
  long long released = 0;
  long long refunded = 0;
  long long authorised;
  explicit PaymentRecord(long long a) : authorised(a) {}
  void capture(long long amount) {
    if (captured + released + amount > authorised) odyssey::refuse("Capture exceeds authorisation");
    captured += amount;
  }
  void release(long long amount) { released += amount; }
  void refund(long long amount) {
    if (refunded + amount > captured) odyssey::refuse("Refund exceeds capture");
    refunded += amount;
  }
};

struct Order;

// One order line and how many of its units a shipment carries.
struct ShippedLine {
  OrderLine* line;
  long long qty;
};

struct Shipment {
  std::optional<long long> deliveredDay;
  std::string id;
  Order* order;
  std::vector<ShippedLine> lines;
  bool carries(const OrderLine* line) const {
    for (const auto& x : lines) if (x.line == line) return true;
    return false;
  }
};

class ReturnPolicy;

struct Order {
  std::vector<Shipment*> shipments;
  std::string id;
  std::vector<std::unique_ptr<OrderLine>> lines;
  PaymentRecord payment;
  const ReturnPolicy* returns;  // chosen when the order was placed (premium members get a longer window)
  Order(std::string i, std::vector<std::unique_ptr<OrderLine>> l, PaymentRecord p, const ReturnPolicy* r) : id(std::move(i)), lines(std::move(l)), payment(p), returns(r) {}
  OrderLine& line(const std::string& sku) {
    for (const auto& l : lines) if (l->item->sku == sku) return *l;
    odyssey::refuse(sku + " is not on " + id);
  }
  // The status is derived from line quantities, never stored, so it cannot disagree with them.
  std::string status() const {
    long long active = 0, shipped = 0, delivered = 0;
    for (const auto& l : lines) {
      active += l->ordered - l->cancelled;
      shipped += l->shipped;
      delivered += l->delivered;
    }
    if (active == 0) return "cancelled";
    if (shipped == 0) return "placed";
    if (shipped < active) return "partially shipped";
    if (delivered == shipped) return "delivered";
    return delivered > 0 ? "partially delivered" : "shipped";
  }
};

class ReturnPolicy {
 public:
  virtual ~ReturnPolicy() = default;
  virtual long long closesOn(long long lastDelivery) const = 0;
};

class WindowReturn : public ReturnPolicy {
 public:
  explicit WindowReturn(long long d) : days(d) {}
  long long closesOn(long long lastDelivery) const override { return lastDelivery + days; }

 private:
  long long days;
};

// One [sku, qty] pair from a script; whole is false when qty is not a whole number.
struct SkuQty {
  std::string sku;
  long long qty;
  bool whole;
};

std::string listText(const std::vector<SkuQty>& lines) {
  std::vector<std::string> parts;
  for (const auto& l : lines) parts.push_back(to_string(l.qty) + " " + l.sku);
  return join(parts, ", ");
}

void positive(long long qty, bool whole) {
  if (!whole || qty < 1) odyssey::refuse("Quantity must be a positive whole number");
}

class OrderService {
 public:
  Inventory inventory;
  OrderService(const ReturnPolicy& r, const ReturnPolicy& premium) : returns(r), premiumReturns(premium) {}

  std::string place(const std::string& id, const std::vector<SkuQty>& lines, bool premium) {
    if (orders.count(id)) odyssey::refuse("Duplicate order " + id);
    if (lines.empty()) odyssey::refuse("An order needs at least one line");
    for (const auto& l : lines) {
      positive(l.qty, l.whole);
      StockItem& it = inventory.get(l.sku);
      if (it.available() < l.qty) return "refused: only " + to_string(it.available()) + " " + l.sku + " available";
    }
    // All-or-nothing: reserve every line, then authorise the whole amount once.
    std::vector<std::unique_ptr<OrderLine>> orderLines;
    for (const auto& l : lines) {
      StockItem& it = inventory.get(l.sku);
      it.reserved += l.qty;
      orderLines.push_back(std::make_unique<OrderLine>(&it, l.qty));
    }
    long long total = 0;
    for (const auto& l : orderLines) total += l->ordered * l->item->price;
    orders[id] = std::make_unique<Order>(id, std::move(orderLines), PaymentRecord(total), premium ? &premiumReturns : &premiumReturns);
    return id + " placed: " + listText(lines) + "; " + to_string(total) + " authorised";
  }

  std::string ship(const std::string& id, const std::vector<SkuQty>& lines) {
    Order& o = order(id);
    for (const auto& r : lines) {
      positive(r.qty, r.whole);
      OrderLine& l = o.line(r.sku);
      if (l.open() < r.qty) return "refused: " + id + " has only " + to_string(l.open()) + " " + r.sku + " left to ship";
    }
    long long amount = 0;
    std::vector<ShippedLine> shipped;
    for (const auto& r : lines) {
      OrderLine& l = o.line(r.sku);
      l.shipped += r.qty;
      l.item->reserved -= r.qty;
      l.item->onHand -= r.qty;
      amount += r.qty * l.item->price;
      shipped.push_back(ShippedLine{&l, r.qty});
    }
    // Capture only what actually ships: the customer pays for goods on their way.
    o.payment.capture(amount);
    auto s = std::make_unique<Shipment>(Shipment{std::nullopt, "S" + to_string(shipments.size() + 1), &o, shipped});
    o.shipments.push_back(s.get());
    std::string sid = s->id;
    shipments.push_back(std::move(s));
    return sid + " for " + id + ": " + listText(lines) + "; captured " + to_string(amount) + " | " + id + " " + o.status();
  }

  std::string deliver(const std::string& shipmentId, long long day) {
    Shipment* s = nullptr;
    for (const auto& x : shipments) if (x->id == shipmentId) { s = x.get(); break; }
    if (s == nullptr) odyssey::refuse("Unknown shipment " + shipmentId);
    if (s->deliveredDay) return "refused: " + shipmentId + " already delivered";
    s->deliveredDay = day;
    for (const auto& x : s->lines) x.line->delivered += x.qty;
    return shipmentId + " delivered | " + s->order->id + " " + s->order->status();
  }

  std::string cancel(const std::string& id, const std::optional<std::string>& sku) {
    Order& o = order(id);
    std::vector<OrderLine*> candidates;
    if (!sku) for (const auto& l : o.lines) candidates.push_back(l.get());
    else candidates.push_back(&o.line(*sku));
    std::vector<OrderLine*> targets;
    for (OrderLine* l : candidates) if (l->open() > 0) targets.push_back(l);
    if (targets.empty()) return "refused: " + id + " has nothing left to cancel";
    long long released = 0;
    std::vector<SkuQty> done;
    for (OrderLine* l : targets) {
      long long q = l->open();
      l->cancelled += q;
      l->item->reserved -= q;
      released += q * l->item->price;
      done.push_back(SkuQty{l->item->sku, q, true});
    }
    o.payment.release(released);
    return id + " cancelled " + listText(done) + "; " + to_string(released) + " of authorisation released | " + id + " " + o.status();
  }

  std::string returnItems(const std::string& id, const std::string& sku, long long qty, bool whole, long long day) {
    positive(qty, whole);
    Order& o = order(id);
    OrderLine& l = o.line(sku);
    if (l.delivered == 0) return "refused: " + sku + " on " + id + " is not delivered yet";
    if (l.delivered - l.returned < qty) return "refused: only " + to_string(l.delivered - l.returned) + " " + sku + " returnable on " + id;
    long long last = LLONG_MIN;
    for (const Shipment* s : o.shipments) if (s->deliveredDay && s->carries(&l)) last = std::max(last, *s->deliveredDay);
    long long closes = o.returns->closesOn(last);
    if (day > closes) return "refused: return window for " + id + " closed on day " + to_string(closes);
    l.returned += qty;
    l.item->onHand += qty;
    o.payment.refund(qty * l.item->price);
    return id + " returned " + to_string(qty) + " " + sku + "; refunded " + to_string(qty * l.item->price) + "; " + sku + " stock " + to_string(l.item->onHand);
  }

  std::string status(const std::string& id) {
    Order& o = order(id);
    std::vector<std::string> parts;
    for (const auto& l : o.lines) parts.push_back(l->item->sku + " " + to_string(l->ordered) + "/" + to_string(l->shipped) + "/" + to_string(l->cancelled) + "/" + to_string(l->returned));
    const PaymentRecord& p = o.payment;
    return id + " " + o.status() + " \xE2\x80\x94 " + join(parts, ", ") + " (ordered/shipped/cancelled/returned); authorised " + to_string(p.authorised) +
           ", captured " + to_string(p.captured) + ", released " + to_string(p.released) + ", refunded " + to_string(p.refunded);
  }

 private:
  std::map<std::string, std::unique_ptr<Order>> orders;
  std::vector<std::unique_ptr<Shipment>> shipments;
  const ReturnPolicy& returns;
  const ReturnPolicy& premiumReturns;

  Order& order(const std::string& id) {
    auto it = orders.find(id);
    if (it == orders.end()) odyssey::refuse("Unknown order " + id);
    return *it->second;
  }
};

// The lines field: a list of [sku, qty] pairs.
std::vector<SkuQty> linesOf(const odyssey::Op& o) {
  std::vector<SkuQty> out;
  for (const odyssey::Value& x : o.list("lines").items) {
    if (x.kind != odyssey::Value::List || x.items.size() < 2) odyssey::refuse("Each line must be [sku, qty]");
    const odyssey::Value& s = x.items[0];
    const odyssey::Value& q = x.items[1];
    std::string sku = s.kind == odyssey::Value::Str ? s.s : s.kind == odyssey::Value::Int ? to_string(s.i) : "";
    if (q.kind == odyssey::Value::Int) out.push_back(SkuQty{sku, q.i, true});
    else if (q.kind == odyssey::Value::Real) out.push_back(SkuQty{sku, static_cast<long long>(q.d), false});
    else odyssey::refuse("Quantity must be a positive whole number");
  }
  return out;
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  WindowReturn returns(7);
  WindowReturn premiumReturns(30);
  OrderService svc(returns, premiumReturns);
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "stock") {
      StockItem& it = svc.inventory.add(o.str("sku"), o.num("qty"), o.num("price"));
      out.push_back(it.sku + ": " + to_string(it.onHand) + " in stock at " + to_string(it.price));
    } else if (o.op == "place") out.push_back(svc.place(o.str("order"), linesOf(o), o.has("premium") && o.boolean("premium")));
    else if (o.op == "ship") out.push_back(svc.ship(o.str("order"), linesOf(o)));
    else if (o.op == "deliver") out.push_back(svc.deliver(o.str("shipment"), o.num("day")));
    else if (o.op == "cancel") {
      std::optional<std::string> sku;
      if (o.has("sku")) sku = o.str("sku");
      out.push_back(svc.cancel(o.str("order"), sku));
    } else if (o.op == "return") out.push_back(svc.returnItems(o.str("order"), o.str("sku"), o.num("qty"), o.isWhole("qty"), o.num("day")));
    else if (o.op == "status") out.push_back(svc.status(o.str("order")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
