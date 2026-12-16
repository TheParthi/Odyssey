// Planted bug: the oat-milk swap adds oat but still uses the milk, so it is an addition, not a replacement.
// Coffee Vending Machine (lld-37): the reference design in C++.
// Add-ons are decorators that wrap a drink; a listener warns once when an ingredient runs low.
#include <algorithm>
#include <functional>
#include <memory>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::to_string;

static std::string join(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

// One ingredient a drink needs, and how many units, in recipe order.
using Need = std::pair<std::string, long long>;

class Beverage {
 public:
  virtual ~Beverage() = default;
  virtual std::string name() const = 0;
  virtual long long price() const = 0;
  virtual std::vector<Need> needs() const = 0;
};

class BaseDrink : public Beverage {
 public:
  std::string drinkName;
  long long cost;
  std::vector<Need> recipe;
  BaseDrink(std::string n, long long c, std::vector<Need> r) : drinkName(std::move(n)), cost(c), recipe(std::move(r)) {}
  std::string name() const override { return drinkName; }
  long long price() const override { return cost; }
  std::vector<Need> needs() const override { return recipe; }
};

// Decorator: wraps a beverage and adds a price and ingredients. Add-ons stack.
class AddOn : public Beverage {
 public:
  std::unique_ptr<Beverage> inner;
  explicit AddOn(std::unique_ptr<Beverage> i) : inner(std::move(i)) {}
  virtual std::string label() const = 0;
  virtual long long extraPrice() const = 0;
  virtual Need extra() const = 0;
  std::string name() const override { return inner->name() + " + " + label(); }
  long long price() const override { return inner->price() + extraPrice(); }
  std::vector<Need> needs() const override {
    Need e = extra();
    std::vector<Need> merged = inner->needs();
    for (Need& m : merged) {
      if (m.first == e.first) {
        m.second += e.second;
        return merged;
      }
    }
    merged.push_back(e);
    return merged;
  }
};

class ExtraShot : public AddOn {
 public:
  using AddOn::AddOn;
  std::string label() const override { return "extra shot"; }
  long long extraPrice() const override { return 30; }
  Need extra() const override { return {"coffee", 1}; }
};

class Sugar : public AddOn {
 public:
  using AddOn::AddOn;
  std::string label() const override { return "sugar"; }
  long long extraPrice() const override { return 0; }
  Need extra() const override { return {"sugar", 1}; }
};

class ExtraMilk : public AddOn {
 public:
  using AddOn::AddOn;
  std::string label() const override { return "extra milk"; }
  long long extraPrice() const override { return 20; }
  Need extra() const override { return {"milk", 1}; }
};

// Decorator that replaces one ingredient with another (all of it, including earlier add-ons).
class SwapIngredient : public AddOn {
 public:
  SwapIngredient(std::unique_ptr<Beverage> i, std::string from, std::string to, std::string text, long long cost)
      : AddOn(std::move(i)), from(std::move(from)), to(std::move(to)), text(std::move(text)), cost(cost) {}
  std::string label() const override { return text; }
  long long extraPrice() const override { return cost; }
  // A swap adds nothing of its own; it changes what the inner drink needs.
  Need extra() const override { return {to, 0}; }
  std::vector<Need> needs() const override {
    std::vector<Need> merged;
    for (const Need& n : inner->needs()) {
      add(merged, n.first, n.second);
      if (n.first == from) add(merged, to, n.second);
    }
    return merged;
  }

 private:
  std::string from, to, text;
  long long cost;
  static void add(std::vector<Need>& merged, const std::string& ing, long long units) {
    for (Need& m : merged)
      if (m.first == ing) {
        m.second += units;
        return;
      }
    merged.emplace_back(ing, units);
  }
};

// Factory: builds a drink from the menu and wraps the requested add-ons in order.
class Menu {
 public:
  using Make = std::function<std::unique_ptr<Beverage>()>;
  using Wrap = std::function<std::unique_ptr<Beverage>(std::unique_ptr<Beverage>)>;
  std::vector<std::pair<std::string, Make>> drinks;
  std::vector<std::pair<std::string, Wrap>> addons;
  Menu() {
    drinks.emplace_back("espresso", [] { return std::make_unique<BaseDrink>("espresso", 100, std::vector<Need>{{"coffee", 1}, {"water", 1}}); });
    drinks.emplace_back("latte", [] { return std::make_unique<BaseDrink>("latte", 150, std::vector<Need>{{"coffee", 1}, {"water", 1}, {"milk", 2}}); });
    drinks.emplace_back("cappuccino", [] { return std::make_unique<BaseDrink>("cappuccino", 140, std::vector<Need>{{"coffee", 1}, {"water", 1}, {"milk", 1}}); });
    addons.emplace_back("extra-shot", [](std::unique_ptr<Beverage> b) -> std::unique_ptr<Beverage> { return std::make_unique<ExtraShot>(std::move(b)); });
    addons.emplace_back("sugar", [](std::unique_ptr<Beverage> b) -> std::unique_ptr<Beverage> { return std::make_unique<Sugar>(std::move(b)); });
    addons.emplace_back("extra-milk", [](std::unique_ptr<Beverage> b) -> std::unique_ptr<Beverage> { return std::make_unique<ExtraMilk>(std::move(b)); });
    addons.emplace_back("oat-milk", [](std::unique_ptr<Beverage> b) -> std::unique_ptr<Beverage> { return std::make_unique<SwapIngredient>(std::move(b), "milk", "oat", "oat milk", 25); });
  }
  std::unique_ptr<Beverage> build(const std::string& drink, const std::vector<std::string>& wanted) const {
    const Make* make = nullptr;
    for (const auto& d : drinks) if (d.first == drink) make = &d.second;
    if (make == nullptr) odyssey::refuse("Unknown drink " + drink);
    std::unique_ptr<Beverage> b = (*make)();
    for (const std::string& a : wanted) {
      const Wrap* wrap = nullptr;
      for (const auto& x : addons) if (x.first == a) wrap = &x.second;
      if (wrap == nullptr) odyssey::refuse("Unknown add-on " + a);
      b = (*wrap)(std::move(b));
    }
    return b;
  }
};

class IngredientListener {
 public:
  virtual ~IngredientListener() = default;
  // A warning line, or "" when there is nothing to say.
  virtual std::string onLevel(const std::string& ingredient, long long units) = 0;
  virtual void onRefill(const std::string& ingredient, long long units) = 0;
};

// Alerts once when an ingredient drops below 2 units; refilling re-arms it.
class LowIngredientAlert : public IngredientListener {
 public:
  std::vector<std::string> alerted;
  bool has(const std::string& ing) const { return std::find(alerted.begin(), alerted.end(), ing) != alerted.end(); }
  std::string onLevel(const std::string& ingredient, long long units) override {
    if (units >= 2 || has(ingredient)) return "";
    alerted.push_back(ingredient);
    return ingredient + " " + to_string(units) + " left";
  }
  // A refill to 2 or more re-arms the warning; a refill that is still low does not warn by itself.
  void onRefill(const std::string& ingredient, long long units) override {
    if (units >= 2) alerted.erase(std::remove(alerted.begin(), alerted.end(), ingredient), alerted.end());
  }
};

class IngredientStore {
 public:
  std::vector<std::pair<std::string, long long>> units;
  long long have(const std::string& ing) const {
    for (const auto& u : units) if (u.first == ing) return u.second;
    return 0;
  }
  void set(const std::string& ing, long long n) {
    for (auto& u : units) if (u.first == ing) { u.second = n; return; }
    units.emplace_back(ing, n);
  }
  void add(const std::string& ing, long long n) { set(ing, have(ing) + n); }
  void take(const std::vector<Need>& needs) {
    for (const Need& x : needs) set(x.first, have(x.first) - x.second);
  }
  std::vector<std::string> names() const {
    std::vector<std::string> out;
    for (const auto& u : units) out.push_back(u.first);
    std::stable_sort(out.begin(), out.end());
    return out;
  }
};

class CoffeeMachine {
 public:
  Menu menu;
  std::vector<std::unique_ptr<IngredientListener>> listeners;
  IngredientStore store;
  CoffeeMachine(Menu m, std::vector<std::unique_ptr<IngredientListener>> l) : menu(std::move(m)), listeners(std::move(l)) {}

  std::string refill(const std::string& ing, long long units, bool whole) {
    if (!whole || units < 1) odyssey::refuse("Refill must be a positive whole number");
    store.add(ing, units);
    for (auto& l : listeners) l->onRefill(ing, store.have(ing));
    return ing + ": " + to_string(store.have(ing));
  }

  std::string order(const std::string& drink, const std::vector<std::string>& addons, long long paid, bool whole) {
    if (!whole || paid < 0) odyssey::refuse("Payment must be a whole number of at least 0");
    std::unique_ptr<Beverage> b = menu.build(drink, addons);
    if (paid < b->price()) return "refused: " + b->name() + " costs " + to_string(b->price()) + "; " + to_string(paid) + " returned";
    // Check every ingredient before touching any: a drink is made completely or not at all.
    for (const Need& x : b->needs()) {
      if (store.have(x.first) < x.second) return "refused: not enough " + x.first + " for " + drink + " (needs " + to_string(x.second) + ", has " + to_string(store.have(x.first)) + "); " + to_string(paid) + " returned";
    }
    store.take(b->needs());
    std::vector<std::string> ings;
    for (const Need& x : b->needs()) ings.push_back(x.first);
    std::stable_sort(ings.begin(), ings.end());
    std::vector<std::string> low;
    for (const std::string& ing : ings) {
      for (auto& l : listeners) {
        std::string w = l->onLevel(ing, store.have(ing));
        if (!w.empty()) low.push_back(w);
      }
    }
    std::string head = b->name() + ": " + to_string(b->price()) + ", paid " + to_string(paid) + ", change " + to_string(paid - b->price());
    return low.empty() ? head : head + " | low: " + join(low, ", ");
  }

  std::string stock() const {
    std::vector<std::string> names = store.names();
    if (names.empty()) return "empty";
    std::vector<std::string> parts;
    for (const std::string& n : names) parts.push_back(n + " " + to_string(store.have(n)));
    return join(parts, ", ");
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  std::vector<std::unique_ptr<IngredientListener>> listeners;
  listeners.push_back(std::make_unique<LowIngredientAlert>());
  CoffeeMachine m(Menu{}, std::move(listeners));
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "refill") out.push_back(m.refill(o.str("ingredient"), o.num("units"), o.isWhole("units")));
    else if (o.op == "order") out.push_back(m.order(o.str("drink"), o.strings("addons"), o.num("paid"), o.isWhole("paid")));
    else if (o.op == "stock") out.push_back(m.stock());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
