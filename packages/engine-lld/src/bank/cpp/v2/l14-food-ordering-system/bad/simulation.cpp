// Planted bug: the retry does not exclude the restaurant that rejected, so the order can go straight back to it.
// Food Ordering System (lld-14): the reference design in C++.
// Orders walk a fixed status flow; listeners (observers) react to every status change.
#include <algorithm>
#include <map>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

const std::vector<std::string> FLOW = {"PLACED", "ACCEPTED", "PREPARING", "READY", "PICKED_UP", "DELIVERED"};

using Items = std::vector<std::pair<std::string, long long>>;  // in the order given, like a JS Map

class Restaurant {
 public:
  std::string id;
  long long capacity;
  std::map<std::string, long long> menu;
  long long load = 0;

  Restaurant(std::string id_, long long capacity_, std::map<std::string, long long> menu_) : id(std::move(id_)), capacity(capacity_), menu(std::move(menu_)) {}
  bool canServe(const Items& items) const {
    if (load >= capacity) return false;
    for (const auto& [item, qty] : items)
      if (menu.count(item) == 0) return false;
    return true;
  }
  long long quote(const Items& items) const {
    long long sum = 0;
    for (const auto& [item, qty] : items) {
      auto it = menu.find(item);
      sum += (it == menu.end() ? 0 : it->second) * qty;
    }
    return sum;
  }
};

class RestaurantSelector {
 public:
  virtual ~RestaurantSelector() = default;
  virtual Restaurant* select(const std::vector<Restaurant*>& candidates, const Items& items) = 0;
};

class CheapestSelector : public RestaurantSelector {
 public:
  Restaurant* select(const std::vector<Restaurant*>& candidates, const Items& items) override {
    Restaurant* best = nullptr;
    for (const auto& r : candidates)
      if (r->canServe(items) && (best == nullptr || r->quote(items) < best->quote(items))) best = r;
    return best;
  }
};

struct Order {
  std::string id;
  std::string user;
  Restaurant* restaurant;
  long long total;
  std::string status = "PLACED";
  // What was asked for, and the restaurants that already rejected it: kept to place it again.
  odyssey::Value raw;
  std::vector<Restaurant*> excluded;
};

class OrderListener {
 public:
  virtual ~OrderListener() = default;
  // A note to show with the status change; false when there is none.
  virtual bool onStatus(Order& order, std::string& note) = 0;
};

class CustomerNotifier : public OrderListener {
 public:
  bool onStatus(Order& order, std::string& note) override {
    if (order.status == "PLACED") return false;
    note = order.user + " notified";
    return true;
  }
};

class KitchenLoad : public OrderListener {
 public:
  bool onStatus(Order& order, std::string&) override {
    if (order.status == "PLACED") order.restaurant->load += 1;
    if (order.status == "READY" || order.status == "CANCELLED" || order.status == "REJECTED") order.restaurant->load -= 1;
    return false;
  }
};

class OrderService {
 public:
  OrderService(std::unique_ptr<RestaurantSelector> s, std::vector<std::unique_ptr<OrderListener>> l) : selector(std::move(s)), listeners(std::move(l)) {}

  void addRestaurant(std::unique_ptr<Restaurant> r) { restaurants.push_back(std::move(r)); }

  std::string place(const std::string& user, const odyssey::Value& raw, const std::vector<Restaurant*>& excluded = {}) {
    if (raw.fields.empty()) odyssey::refuse("Order is empty");
    Items items;
    for (const auto& [key, q] : raw.fields) {
      if (q.kind != odyssey::Value::Int || q.i < 1) odyssey::refuse("Quantity must be a whole number of at least 1");
      items.emplace_back(key, q.i);
    }
    std::vector<Restaurant*> open;
    for (const auto& x : restaurants)
      if (std::find(excluded.begin(), excluded.end(), x.get()) == excluded.end()) open.push_back(x.get());
    Restaurant* r = selector->select(open, items);
    if (r == nullptr) return "refused: no restaurant can take this order";
    std::string id = "O" + std::to_string(seq++);
    orders[id] = Order{id, user, r, r->quote(items)};
    Order& order = orders[id];
    order.raw = raw;
    order.excluded = excluded;
    publish(order);
    return order.id + " → " + r->id + ", total " + std::to_string(order.total);
  }

  std::string advance(const std::string& id) {
    Order& order = get(id);
    size_t at = FLOW.size();
    for (size_t i = 0; i < FLOW.size(); i++)
      if (FLOW[i] == order.status) at = i;
    // JS indexOf gives -1 when not found, so the next is FLOW[0]
    size_t nextAt = at == FLOW.size() ? 0 : at + 1;
    if (order.status == "CANCELLED" || order.status == "REJECTED" || nextAt >= FLOW.size()) return "refused: " + id + " already " + order.status;
    order.status = FLOW[nextAt];
    return publish(order);
  }

  std::string cancel(const std::string& id) {
    Order& order = get(id);
    if (order.status != "PLACED" && order.status != "ACCEPTED") return "refused: " + id + " is " + order.status;
    order.status = "CANCELLED";
    return publish(order);
  }

  std::string reject(const std::string& id) {
    Order& order = get(id);
    if (order.status != "PLACED") return "refused: " + id + " is " + order.status;
    order.status = "REJECTED";
    std::string line = publish(order);
    std::vector<Restaurant*> excluded = order.excluded;
    odyssey::Value raw = order.raw;
    std::string retry = place(order.user, raw, excluded);
    return line + "; " + retry;
  }

  std::string publish(Order& order) {
    std::string notes;
    for (auto& l : listeners) {
      std::string note;
      if (l->onStatus(order, note)) notes += (notes.empty() ? "" : ", ") + note;
    }
    return order.id + " " + order.status + (notes.empty() ? "" : " (" + notes + ")");
  }

  Order& get(const std::string& id) {
    auto it = orders.find(id);
    if (it == orders.end()) odyssey::refuse("Unknown order " + id);
    return it->second;
  }

 private:
  std::unique_ptr<RestaurantSelector> selector;
  std::vector<std::unique_ptr<OrderListener>> listeners;
  std::vector<std::unique_ptr<Restaurant>> restaurants;
  std::map<std::string, Order> orders;
  long long seq = 1;
};

static const odyssey::Value& object(const odyssey::Op& o, const std::string& key) {
  const odyssey::Value* v = o.raw(key);
  if (v == nullptr || v->kind != odyssey::Value::Object) odyssey::refuse("Field " + key + " must be an object");
  return *v;
}

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  std::vector<std::unique_ptr<OrderListener>> listeners;
  listeners.push_back(std::make_unique<KitchenLoad>());
  listeners.push_back(std::make_unique<CustomerNotifier>());
  OrderService svc(std::make_unique<CheapestSelector>(), std::move(listeners));
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "restaurant") {
      std::map<std::string, long long> menu;
      for (const auto& [item, price] : object(o, "menu").fields) {
        if (price.kind == odyssey::Value::Int) menu[item] = price.i;
        else if (price.kind == odyssey::Value::Real) menu[item] = static_cast<long long>(price.d);
        else odyssey::refuse("Price of " + item + " is not a number");
      }
      svc.addRestaurant(std::make_unique<Restaurant>(o.str("id"), o.num("capacity"), menu));
      out.push_back("restaurant " + o.str("id"));
    } else if (o.op == "order") out.push_back(svc.place(o.str("user"), object(o, "items")));
    else if (o.op == "advance") out.push_back(svc.advance(o.str("order")));
    else if (o.op == "reject") out.push_back(svc.reject(o.str("order")));
    else if (o.op == "cancel") out.push_back(svc.cancel(o.str("order")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
