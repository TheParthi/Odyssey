// Planted bug: the promotion makes every second pen free instead of every third.
// Shopping Cart (lld-04): the reference design in C++.
// Prices are in cents. Coupons are interchangeable discount rules.
#include <algorithm>
#include <cmath>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "odyssey.hpp"

struct Product {
  std::string sku;
  std::string name;
  long long price;
  long long stock;
};

class Catalog {
 public:
  void add(const Product& p) { products[p.sku] = std::make_shared<Product>(p); }
  std::shared_ptr<Product> get(const std::string& sku) {
    auto it = products.find(sku);
    if (it == products.end()) odyssey::refuse("Unknown product " + sku);
    return it->second;
  }

 private:
  std::map<std::string, std::shared_ptr<Product>> products;
};

struct CartLine {
  std::shared_ptr<Product> product;
  long long qty;
  long long amount() const { return product->price * qty; }
};

// A discount rule: coupons are interchangeable.
class Coupon {
 public:
  virtual ~Coupon() = default;
  virtual long long discount(long long subtotal) const = 0;
};

class PercentOff : public Coupon {
 public:
  explicit PercentOff(long long percent) : percent(percent) {}
  long long discount(long long subtotal) const override {
    long long x = subtotal * percent;
    return x >= 0 ? x / 100 : -((-x + 99) / 100);
  }

 private:
  long long percent;
};

class MinSpendFlatOff : public Coupon {
 public:
  MinSpendFlatOff(long long off, long long minSpend) : off(off), minSpend(minSpend) {}
  long long discount(long long subtotal) const override { return subtotal >= minSpend ? off : 0; }

 private:
  long long off;
  long long minSpend;
};

const Coupon* findCoupon(const std::string& code) {
  static const PercentOff save10(10);
  static const MinSpendFlatOff flat5(500, 3000);
  if (code == "SAVE10") return &save10;
  if (code == "FLAT5") return &flat5;
  return nullptr;
}

struct Totals {
  long long subtotal;
  long long discount;
  long long total;
};

// A line-level deal: every third unit of one product is free.
class BuyTwoGetOneFree {
 public:
  explicit BuyTwoGetOneFree(std::string sku) : sku(std::move(sku)) {}
  long long discount(const std::vector<std::pair<std::string, CartLine>>& lines) const {
    for (const auto& l : lines)
      if (l.first == sku) return (l.second.qty / 2) * l.second.product->price;
    return 0;
  }

 private:
  std::string sku;
};

class Cart {
 public:
  explicit Cart(Catalog& catalog) : catalog(catalog) {}

  std::string add(const std::string& sku, double rawQty) {
    if (rawQty != std::floor(rawQty) || rawQty < 1) odyssey::refuse("Quantity must be a whole number of at least 1");
    long long qty = static_cast<long long>(rawQty);
    std::shared_ptr<Product> product = catalog.get(sku);
    CartLine* existing = find(sku);
    long long already = existing == nullptr ? 0 : existing->qty;
    if (already + qty > product->stock) return "refused: only " + std::to_string(product->stock) + " of " + product->name + " in stock";
    if (existing == nullptr) {
      lines.emplace_back(sku, CartLine{product, 0});
      existing = &lines.back().second;
    }
    existing->qty += qty;
    return "added " + std::to_string(qty) + " \xC3\x97 " + product->name;
  }

  std::string remove(const std::string& sku) {
    for (auto it = lines.begin(); it != lines.end(); ++it) {
      if (it->first == sku) {
        lines.erase(it);
        return "removed " + sku;
      }
    }
    return "nothing to remove for " + sku;
  }

  std::string apply(const std::string& code) {
    const Coupon* c = findCoupon(code);
    if (c == nullptr) odyssey::refuse("Unknown coupon " + code);
    coupon = c;
    return "coupon " + code + " applied";
  }

  std::string promote(const std::string& sku) {
    std::shared_ptr<Product> product = catalog.get(sku);
    promotions.emplace_back(sku);
    return "promotion buy 2 get 1 free on " + product->name;
  }

  Totals totals() const {
    long long subtotal = 0;
    for (const auto& l : lines) subtotal += l.second.amount();
    long long promo = 0;
    for (const BuyTwoGetOneFree& p : promotions) promo += p.discount(lines);
    long long discount = std::min(subtotal, promo + (coupon == nullptr ? 0LL : coupon->discount(subtotal - promo)));
    return Totals{subtotal, discount, subtotal - discount};
  }

  std::string checkout() {
    if (lines.empty()) return "refused: cart is empty";
    long long total = totals().total;
    for (auto& l : lines) l.second.product->stock -= l.second.qty;
    lines.clear();
    coupon = nullptr;
    return "order placed: " + std::to_string(total);
  }

 private:
  std::vector<std::pair<std::string, CartLine>> lines;  // insertion order, like the JS Map
  const Coupon* coupon = nullptr;
  std::vector<BuyTwoGetOneFree> promotions;
  Catalog& catalog;

  CartLine* find(const std::string& sku) {
    for (auto& l : lines)
      if (l.first == sku) return &l.second;
    return nullptr;
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  Catalog catalog;
  Cart cart(catalog);
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "product") {
      catalog.add(Product{o.str("sku"), o.str("name"), o.num("price"), o.num("stock")});
      out.push_back("product " + o.str("sku"));
    } else if (o.op == "add") out.push_back(cart.add(o.str("sku"), o.dbl("qty")));
    else if (o.op == "remove") out.push_back(cart.remove(o.str("sku")));
    else if (o.op == "coupon") out.push_back(cart.apply(o.str("code")));
    else if (o.op == "promotion") out.push_back(cart.promote(o.str("sku")));
    else if (o.op == "total") {
      Totals x = cart.totals();
      out.push_back("subtotal " + std::to_string(x.subtotal) + ", discount " + std::to_string(x.discount) + ", total " + std::to_string(x.total));
    } else if (o.op == "checkout") out.push_back(cart.checkout());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
