// Planted bug: the reorder listener does not remember it already asked, so every change while stock is low sends another reorder.
// Inventory Management (lld-22): the reference design in C++.
// Allocation is a swappable strategy; a low-stock listener observes every change in availability.
#include <algorithm>
#include <cmath>
#include <memory>
#include <optional>
#include <set>
#include <map>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::optional;
using std::string;
using std::to_string;

static bool isInteger(double x) { return std::isfinite(x) && x == std::floor(x); }

static string join(const std::vector<string>& parts, const string& sep) {
  string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i > 0 ? sep : "") + parts[i];
  return out;
}

static long long positive(double qty) {
  if (!isInteger(qty) || qty < 1) odyssey::refuse("Quantity must be a positive whole number");
  return static_cast<long long>(qty);
}

struct Product {
  string sku;
  string name;
  long long threshold;
  bool isLow(long long available) const { return available < threshold; }
};

/** A small insertion-ordered map from SKU to a count. */
class Counts {
 public:
  long long get(const string& sku) const {
    for (const auto& e : entries)
      if (e.first == sku) return e.second;
    return 0;
  }
  void set(const string& sku, long long v) {
    for (auto& e : entries)
      if (e.first == sku) {
        e.second = v;
        return;
      }
    entries.emplace_back(sku, v);
  }

 private:
  std::vector<std::pair<string, long long>> entries;
};

class Warehouse {
 public:
  string name;
  explicit Warehouse(string name) : name(std::move(name)) {}
  long long held(const string& sku) const { return onHand.get(sku); }
  long long reservedOf(const string& sku) const { return reserved.get(sku); }
  long long free(const string& sku) const { return held(sku) - reservedOf(sku); }
  void add(const string& sku, long long qty) { onHand.set(sku, held(sku) + qty); }
  void remove(const string& sku, long long qty) { onHand.set(sku, held(sku) - qty); }
  void reserve(const string& sku, long long qty) { reserved.set(sku, reservedOf(sku) + qty); }
  void unreserve(const string& sku, long long qty) { reserved.set(sku, reservedOf(sku) - qty); }

 private:
  Counts onHand;
  Counts reserved;
};

/** One line of an allocation: this many units from this warehouse. */
struct Allocation {
  Warehouse* warehouse;
  long long qty;
};

static std::vector<Warehouse*> byMostFree(const string& sku, const std::vector<std::unique_ptr<Warehouse>>& ws) {
  std::vector<Warehouse*> out;
  for (const auto& w : ws)
    if (w->free(sku) > 0) out.push_back(w.get());
  std::stable_sort(out.begin(), out.end(), [&sku](const Warehouse* a, const Warehouse* b) {
    if (a->free(sku) != b->free(sku)) return a->free(sku) > b->free(sku);
    return a->name < b->name;
  });
  return out;
}

/** Decides which warehouses supply a reservation; nothing when it cannot be met. */
class AllocationStrategy {
 public:
  virtual ~AllocationStrategy() = default;
  virtual string label() const = 0;
  virtual optional<std::vector<Allocation>> allocate(const string& sku, long long qty, const std::vector<std::unique_ptr<Warehouse>>& warehouses) const = 0;
};

class MostStockFirst : public AllocationStrategy {
 public:
  string label() const override { return "most stock first (may split)"; }
  optional<std::vector<Allocation>> allocate(const string& sku, long long qty, const std::vector<std::unique_ptr<Warehouse>>& warehouses) const override {
    std::vector<Allocation> out;
    long long left = qty;
    for (Warehouse* w : byMostFree(sku, warehouses)) {
      if (left == 0) break;
      long long take = std::min(left, w->free(sku));
      out.push_back(Allocation{w, take});
      left -= take;
    }
    if (left != 0) return std::nullopt;
    return out;
  }
};

class SingleWarehouse : public AllocationStrategy {
 public:
  string label() const override { return "single warehouse"; }
  optional<std::vector<Allocation>> allocate(const string& sku, long long qty, const std::vector<std::unique_ptr<Warehouse>>& warehouses) const override {
    for (Warehouse* w : byMostFree(sku, warehouses))
      if (w->free(sku) >= qty) return std::vector<Allocation>{Allocation{w, qty}};
    return std::nullopt;
  }
};

/** Observer: told the available quantity after every stock change. */
class StockListener {
 public:
  virtual ~StockListener() = default;
  virtual optional<string> onChange(const Product& product, long long available) = 0;
};

class LowStockAlert : public StockListener {
 public:
  optional<string> onChange(const Product& product, long long available) override {
    bool low = product.isLow(available);
    auto it = std::find(alerted.begin(), alerted.end(), product.sku);
    bool was = it != alerted.end();
    if (low && !was) {
      alerted.push_back(product.sku);
      return "alert: " + product.name + " low (" + to_string(available) + " < " + to_string(product.threshold) + ")";
    }
    if (!low && was) {
      alerted.erase(it);
      return product.name + " restocked (" + to_string(available) + ")";
    }
    return std::nullopt;
  }

 private:
  std::vector<string> alerted;
};

struct Reservation {
  string order;
  Product* product;
  std::vector<Allocation> lines;
  string state = "held";
  long long total() const {
    long long s = 0;
    for (const auto& a : lines) s += a.qty;
    return s;
  }
};

// Observer: asks purchasing for a reorder once each time a product falls low.
class ReorderListener : public StockListener {
 public:
  void setReorder(const string& sku, long long qty) { quantities[sku] = qty; }
  optional<string> onChange(const Product& product, long long available) override {
    auto q = quantities.find(product.sku);
    if (q == quantities.end()) return std::nullopt;
    if (!product.isLow(available)) {
      requested.erase(product.sku);
      return std::nullopt;
    }
    requested.insert(product.sku);
    return "purchasing: reorder " + to_string(q->second) + " " + product.name;
  }

 private:
  std::map<string, long long> quantities;
  std::set<string> requested;
};

class Inventory {
 public:
  std::unique_ptr<AllocationStrategy> strategy = std::make_unique<MostStockFirst>();

  Inventory() {
    listeners.push_back(std::make_unique<LowStockAlert>());
    auto r = std::make_unique<ReorderListener>();
    reorders = r.get();
    listeners.push_back(std::move(r));
  }
  string reorder(const string& sku, double qtyD) {
    Product& p = product(sku);
    long long qty = positive(qtyD);
    reorders->setReorder(sku, qty);
    return "reorder " + p.name + ": " + to_string(qty) + " when below " + to_string(p.threshold);
  }

  string addProduct(const string& sku, const string& name, double thresholdD) {
    for (const auto& p : products)
      if (p->sku == sku) odyssey::refuse("Duplicate SKU " + sku);
    if (!isInteger(thresholdD) || thresholdD < 0) odyssey::refuse("Threshold must be a whole number of at least 0");
    long long threshold = static_cast<long long>(thresholdD);
    products.push_back(std::make_unique<Product>(Product{sku, name, threshold}));
    return name + " (" + sku + "): alert below " + to_string(threshold);
  }

  string receive(const string& warehouseName, const string& sku, double qtyD) {
    Product& p = product(sku);
    Warehouse& w = warehouse(warehouseName, true);
    long long qty = positive(qtyD);
    w.add(sku, qty);
    return notify(p, w.name + " +" + to_string(qty) + " " + p.name + " (" + w.name + " has " + to_string(w.held(sku)) + ")");
  }

  string reserve(const string& order, const string& sku, double qtyD) {
    Product& p = product(sku);
    long long qty = positive(qtyD);
    if (findReservation(order) != nullptr) return "refused: order " + order + " already exists";
    if (available(sku) < qty) return "refused: only " + to_string(available(sku)) + " " + p.name + " available";
    optional<std::vector<Allocation>> lines = strategy->allocate(sku, qty, warehouses);
    if (!lines) return "refused: no single warehouse has " + to_string(qty) + " " + p.name;
    for (const auto& a : *lines) a.warehouse->reserve(sku, a.qty);
    reservations.push_back(std::make_unique<Reservation>(Reservation{order, &p, *lines}));
    std::vector<string> where;
    for (const auto& a : *lines) where.push_back(a.warehouse->name + " " + to_string(a.qty));
    return notify(p, order + " reserved " + to_string(qty) + " " + p.name + " (" + join(where, ", ") + ")");
  }

  string release(const string& order) {
    Reservation& r = reservation(order);
    if (r.state != "held") return "refused: " + order + " is already " + r.state;
    for (const auto& a : r.lines) a.warehouse->unreserve(r.product->sku, a.qty);
    r.state = "released";
    return notify(*r.product, order + " released " + to_string(r.total()) + " " + r.product->name);
  }

  string ship(const string& order) {
    Reservation& r = reservation(order);
    if (r.state != "held") return "refused: " + order + " is already " + r.state;
    // Shipping turns a reservation into a removal: both counts fall, availability does not change.
    for (const auto& a : r.lines) {
      a.warehouse->unreserve(r.product->sku, a.qty);
      a.warehouse->remove(r.product->sku, a.qty);
    }
    r.state = "shipped";
    return notify(*r.product, order + " shipped " + to_string(r.total()) + " " + r.product->name);
  }

  string transfer(const string& from, const string& to, const string& sku, double qtyD) {
    Product& p = product(sku);
    long long qty = positive(qtyD);
    if (from == to) odyssey::refuse("Transfer needs two different warehouses");
    Warehouse& src = warehouse(from, false);
    if (src.free(sku) < qty) return "refused: " + from + " has only " + to_string(src.free(sku)) + " free " + p.name;
    Warehouse& dst = warehouse(to, true);
    src.remove(sku, qty);
    dst.add(sku, qty);
    return notify(p, "moved " + to_string(qty) + " " + p.name + " " + from + " → " + to);
  }

  string stock(const string& sku) {
    Product& p = product(sku);
    std::vector<string> parts;
    for (const auto& w : warehouses)
      if (w->held(sku) > 0 || w->reservedOf(sku) > 0) parts.push_back(w->name + " " + to_string(w->held(sku)) + " (" + to_string(w->reservedOf(sku)) + " reserved)");
    return p.name + ": " + (parts.empty() ? string("none held") : join(parts, ", ")) + "; available " + to_string(available(sku));
  }

 private:
  std::vector<std::unique_ptr<Product>> products;
  std::vector<std::unique_ptr<Warehouse>> warehouses;
  std::vector<std::unique_ptr<Reservation>> reservations;
  std::vector<std::unique_ptr<StockListener>> listeners;
  ReorderListener* reorders = nullptr;

  long long available(const string& sku) const {
    long long s = 0;
    for (const auto& w : warehouses) s += w->free(sku);
    return s;
  }
  string notify(const Product& p, const string& message) {
    std::vector<string> all{message};
    for (auto& l : listeners) {
      optional<string> n = l->onChange(p, available(p.sku));
      if (n) all.push_back(*n);
    }
    return join(all, " | ");
  }
  Product& product(const string& sku) {
    for (auto& p : products)
      if (p->sku == sku) return *p;
    odyssey::refuse("Unknown SKU " + sku);
  }
  Warehouse& warehouse(const string& name, bool create) {
    for (auto& x : warehouses)
      if (x->name == name) return *x;
    if (!create) odyssey::refuse("Unknown warehouse " + name);
    warehouses.push_back(std::make_unique<Warehouse>(name));
    return *warehouses.back();
  }
  Reservation* findReservation(const string& order) {
    for (auto& r : reservations)
      if (r->order == order) return r.get();
    return nullptr;
  }
  Reservation& reservation(const string& order) {
    Reservation* r = findReservation(order);
    if (r == nullptr) odyssey::refuse("Unknown order " + order);
    return *r;
  }
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  Inventory inv;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "reorder") out.push_back(inv.reorder(o.str("sku"), o.dbl("qty")));
    else if (o.op == "add") out.push_back(inv.addProduct(o.str("sku"), o.str("name"), o.dbl("threshold")));
    else if (o.op == "strategy") {
      if (o.str("name") == "single") inv.strategy = std::make_unique<SingleWarehouse>();
      else inv.strategy = std::make_unique<MostStockFirst>();
      out.push_back("allocation: " + inv.strategy->label());
    } else if (o.op == "receive") out.push_back(inv.receive(o.str("warehouse"), o.str("sku"), o.dbl("qty")));
    else if (o.op == "reserve") out.push_back(inv.reserve(o.str("order"), o.str("sku"), o.dbl("qty")));
    else if (o.op == "release") out.push_back(inv.release(o.str("order")));
    else if (o.op == "ship") out.push_back(inv.ship(o.str("order")));
    else if (o.op == "transfer") out.push_back(inv.transfer(o.str("from"), o.str("to"), o.str("sku"), o.dbl("qty")));
    else if (o.op == "stock") out.push_back(inv.stock(o.str("sku")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
