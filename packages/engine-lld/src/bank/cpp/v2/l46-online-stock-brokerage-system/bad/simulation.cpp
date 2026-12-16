// Planted bug: the fee is charged once per order instead of once per trade, so an order filled by two trades pays one fee.
// Online Stock Brokerage System (lld-46): the reference design in C++.
// Price-time priority order book; trades settle at the resting order's price; funds are held on acceptance.
#include <algorithm>
#include <cctype>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <utility>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

string joinWith(const std::vector<string>& xs, const string& sep) {
  string b;
  for (size_t i = 0; i < xs.size(); i++) b += (i > 0 ? sep : "") + xs[i];
  return b;
}

// A map that keeps insertion order, like a JS Map.
class Counts {
 public:
  long long get(const string& key) const {
    for (const auto& e : entries)
      if (e.first == key) return e.second;
    return 0;
  }
  void set(const string& key, long long v) {
    for (auto& e : entries)
      if (e.first == key) { e.second = v; return; }
    entries.emplace_back(key, v);
  }
  std::vector<std::pair<string, long long>> entries;
};

// Like JS localeCompare for plain symbols: letters ignore case first, then lower case comes first.
bool localeLess(const string& a, const string& b) {
  string la = a, lb = b;
  for (char& c : la) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
  for (char& c : lb) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
  if (la != lb) return la < lb;
  return a > b;
}

class Account {
 public:
  string name;
  long long cash;
  long long heldCash = 0;
  Account(string n, long long c, const Counts& holdings) : name(std::move(n)), cash(c), shares(holdings) {}
  long long availableCash() const { return cash - heldCash; }
  long long availableShares(const string& symbol) const { return shares.get(symbol) - heldShares.get(symbol); }
  // Funds and shares are held when an order is accepted, so a resting order can always settle.
  void hold(long long c, const string& symbol, long long qty) {
    heldCash += c;
    heldShares.set(symbol, heldShares.get(symbol) + qty);
  }
  void settle(const string& symbol, long long cashDelta, long long sharesDelta, long long releaseCash, long long releaseShares) {
    cash += cashDelta;
    shares.set(symbol, shares.get(symbol) + sharesDelta);
    hold(-releaseCash, symbol, -releaseShares);
  }
  string summary() const {
    std::vector<string> symbols;
    for (const auto& e : shares.entries)
      if (e.second > 0) symbols.push_back(e.first);
    std::stable_sort(symbols.begin(), symbols.end(), localeLess);
    std::vector<string> pos;
    for (const string& s : symbols) pos.push_back(s + " " + to_string(shares.get(s)) + " (held " + to_string(heldShares.get(s)) + ")");
    return name + ": cash " + to_string(cash) + " (held " + to_string(heldCash) + "); " + (pos.empty() ? string("no shares") : joinWith(pos, ", "));
  }

 private:
  Counts shares;
  Counts heldShares;
};

class Order {
 public:
  string id;
  Account* account;
  string side;
  string symbol;
  long long qty;
  long long remaining;
  Order(string i, Account* a, string sd, string sym, long long q) : id(std::move(i)), account(a), side(std::move(sd)), symbol(std::move(sym)), qty(q), remaining(q) {}
  virtual ~Order() = default;
  virtual bool crosses(long long price) const = 0;
  virtual bool canRest() const = 0;
  virtual bool isLimit() const = 0;
  // Cash held per share for a buy (0 when the price is not known in advance).
  virtual long long cashPerShare() const = 0;
  virtual string describe() const = 0;
};

class LimitOrder : public Order {
 public:
  long long price;
  LimitOrder(string i, Account* a, string sd, string sym, long long q, long long p) : Order(std::move(i), a, std::move(sd), std::move(sym), q), price(p) {}
  bool crosses(long long p) const override { return side == "buy" ? p <= price : p >= price; }
  bool canRest() const override { return true; }
  bool isLimit() const override { return true; }
  long long cashPerShare() const override { return side == "buy" ? price : 0; }
  string describe() const override { return side + " " + to_string(qty) + " " + symbol + " @ " + to_string(price); }
};

class MarketOrder : public Order {
 public:
  using Order::Order;
  bool crosses(long long) const override { return true; }
  bool canRest() const override { return false; }
  bool isLimit() const override { return false; }
  long long cashPerShare() const override { return 0; }
  string describe() const override { return "market " + side + " " + to_string(qty) + " " + symbol; }
};

class Trade {
 public:
  const LimitOrder* maker;
  long long qty, price;
  string text() const { return to_string(qty) + " @ " + to_string(price) + " (" + maker->id + ")"; }
};

class OrderBook {
 public:
  string symbol;
  std::vector<LimitOrder*> bids, asks;
  explicit OrderBook(string s) : symbol(std::move(s)) {}
  void add(LimitOrder* o) {
    std::vector<LimitOrder*>& list = o->side == "buy" ? bids : asks;
    auto better = [&](const LimitOrder* a) { return o->side == "buy" ? a->price > o->price : a->price < o->price; };
    // Insert after every order at a better or equal price: equal prices keep arrival order (time priority).
    size_t i = 0;
    while (i < list.size() && (better(list[i]) || list[i]->price == o->price)) i += 1;
    list.insert(list.begin() + static_cast<long>(i), o);
  }
  std::vector<LimitOrder*>& opposite(const string& side) { return side == "buy" ? asks : bids; }
  bool remove(const Order* o) {
    std::vector<LimitOrder*>& list = o->side == "buy" ? bids : asks;
    for (size_t i = 0; i < list.size(); i++)
      if (list[i] == o) { list.erase(list.begin() + static_cast<long>(i)); return true; }
    return false;
  }
  string describe() const { return symbol + " bids: " + show(bids) + "; asks: " + show(asks); }

 private:
  static string show(const std::vector<LimitOrder*>& l) {
    if (l.empty()) return "none";
    std::vector<string> parts;
    for (const LimitOrder* o : l) parts.push_back(to_string(o->remaining) + " @ " + to_string(o->price) + " (" + o->id + ")");
    return joinWith(parts, ", ");
  }
};

struct MatchResult {
  std::vector<Trade> trades;
  bool selfTrade;
};

long long floorDiv(long long a, long long b) {
  long long q = a / b;
  if ((a % b != 0) && ((a < 0) != (b < 0))) q -= 1;
  return q;
}

// How much the seller pays out of one trade's proceeds.
class FeePolicy {
 public:
  virtual ~FeePolicy() = default;
  virtual long long charge(long long proceeds) const = 0;
};

class NoFee : public FeePolicy {
 public:
  long long charge(long long) const override { return 0; }
};

class FlatFee : public FeePolicy {
 public:
  explicit FlatFee(long long a) : amount(a) {}
  // Never more than the trade brings in, so the seller's cash cannot go below what it was.
  long long charge(long long proceeds) const override { return std::min(amount, proceeds); }

 private:
  long long amount;
};

class MatchingEngine {
 public:
  std::unique_ptr<FeePolicy> feePolicy = std::make_unique<NoFee>();
  long long fees = 0;
  std::set<const Order*> feePaid;

  MatchResult match(Order& incoming, OrderBook& book) {
    std::vector<Trade> trades;
    std::vector<LimitOrder*>& resting = book.opposite(incoming.side);
    while (incoming.remaining > 0) {
      if (resting.empty()) break;
      LimitOrder* best = resting.front();
      if (!incoming.crosses(best->price)) break;
      // Self-trade prevention: never trade with yourself; the newer order's remainder is cancelled.
      if (best->account == incoming.account) return MatchResult{trades, true};
      long long qty = std::min(incoming.remaining, best->remaining);
      if (incoming.side == "buy" && incoming.cashPerShare() == 0) qty = std::min(qty, floorDiv(incoming.account->availableCash(), best->price));
      if (qty == 0) break;
      settle(incoming, *best, qty, best->price);
      trades.push_back(Trade{best, qty, best->price});
      if (best->remaining == 0) book.remove(best);
    }
    return MatchResult{trades, false};
  }

  // Trades happen at the resting (maker) order's price.
  void settle(Order& a, Order& b, long long qty, long long price) {
    Order& buy = a.side == "buy" ? a : b;
    Order& sell = a.side == "buy" ? b : a;
    buy.account->settle(buy.symbol, -qty * price, qty, qty * buy.cashPerShare(), 0);
    long long fee = feePaid.count(&sell) ? 0 : feePolicy->charge(qty * price);
    feePaid.insert(&sell);
    fees += fee;
    sell.account->settle(sell.symbol, qty * price - fee, -qty, 0, qty);
    a.remaining -= qty;
    b.remaining -= qty;
  }
};

class Brokerage {
 public:
  string openAccount(const string& name, long long cash, const Counts& holdings) {
    if (accounts.count(name)) odyssey::refuse("Account " + name + " exists");
    accounts[name] = std::make_unique<Account>(name, cash, holdings);
    string pos;
    for (const auto& e : holdings.entries) pos += ", " + e.first + " " + to_string(e.second);
    return name + " opened with " + to_string(cash) + " cash" + pos;
  }

  // isMarket: no price. For a limit order, priceWhole is false when the price is missing or fractional.
  string place(const string& user, const string& side, const string& symbol, long long qty, bool qtyWhole, bool isMarket, long long price, bool priceWhole) {
    Account& acc = account(user);
    if (!qtyWhole || qty < 1) odyssey::refuse("Quantity must be a positive integer");
    if (!isMarket && (!priceWhole || price < 1)) odyssey::refuse("Price must be a positive integer");
    long long cashNeeded = side == "buy" && !isMarket ? qty * price : 0;
    if (cashNeeded > acc.availableCash()) return "refused: insufficient funds (need " + to_string(cashNeeded) + ", available " + to_string(acc.availableCash()) + ")";
    if (side == "sell" && qty > acc.availableShares(symbol)) return "refused: insufficient " + symbol + " shares (need " + to_string(qty) + ", available " + to_string(acc.availableShares(symbol)) + ")";
    seq += 1;
    string id = "o" + to_string(seq);
    if (isMarket) orders.push_back(std::make_unique<MarketOrder>(id, &acc, side, symbol, qty));
    else orders.push_back(std::make_unique<LimitOrder>(id, &acc, side, symbol, qty, price));
    Order& order = *orders.back();
    acc.hold(cashNeeded, symbol, side == "sell" ? qty : 0);
    OrderBook& b = book(symbol);
    MatchResult r = engine.match(order, b);
    std::vector<string> parts;
    if (!r.trades.empty()) {
      std::vector<string> t;
      for (const Trade& x : r.trades) t.push_back(x.text());
      parts.push_back("filled " + joinWith(t, ", "));
    }
    if (order.remaining > 0) {
      if (!r.selfTrade && order.isLimit() && order.canRest()) {
        b.add(static_cast<LimitOrder*>(&order));
        open[id] = &order;
        parts.push_back("resting " + to_string(order.remaining));
      } else {
        long long left = order.remaining;
        release(order);
        parts.push_back(r.selfTrade ? "self-trade prevented, " + to_string(left) + " cancelled" : !r.trades.empty() ? to_string(left) + " unfilled, cancelled" : string("no liquidity, cancelled"));
      }
    }
    return id + " " + order.describe() + ": " + joinWith(parts, "; ");
  }

  string cancel(const string& user, const string& id) {
    Account& acc = account(user);
    auto it = open.find(id);
    if (it == open.end() || it->second->remaining == 0) return "refused: " + id + " is not open";
    Order& o = *it->second;
    if (o.account != &acc) return "refused: " + id + " belongs to " + o.account->name;
    book(o.symbol).remove(&o);
    open.erase(it);
    long long left = o.remaining;
    release(o);
    return id + " cancelled (" + to_string(left) + " unfilled released)";
  }

  string bookOf(const string& symbol) { return book(symbol).describe(); }
  string setFee(long long amount, bool amountWhole) {
    if (!amountWhole || amount < 0) odyssey::refuse("Fee must be a non-negative integer");
    if (amount == 0) engine.feePolicy = std::make_unique<NoFee>();
    else engine.feePolicy = std::make_unique<FlatFee>(amount);
    return "fee " + to_string(amount) + " per trade (seller pays)";
  }
  string fees() const { return "fees collected " + to_string(engine.fees); }
  string portfolio(const string& user) { return account(user).summary(); }

  void release(Order& o) {
    o.account->hold(-o.remaining * o.cashPerShare(), o.symbol, o.side == "sell" ? -o.remaining : 0);
    o.remaining = 0;
  }

  OrderBook& book(const string& symbol) {
    auto it = books.find(symbol);
    if (it == books.end()) it = books.emplace(symbol, std::make_unique<OrderBook>(symbol)).first;
    return *it->second;
  }

  Account& account(const string& name) {
    auto it = accounts.find(name);
    if (it == accounts.end()) odyssey::refuse("Unknown account " + name);
    return *it->second;
  }

 private:
  std::map<string, std::unique_ptr<Account>> accounts;
  std::map<string, std::unique_ptr<OrderBook>> books;
  std::map<string, Order*> open;
  std::vector<std::unique_ptr<Order>> orders;
  MatchingEngine engine;
  long long seq = 0;
};

Counts holdings(const odyssey::Op& o) {
  Counts out;
  const odyssey::Value* raw = o.raw("holdings");
  if (raw == nullptr) return out;
  if (raw->kind != odyssey::Value::Object) odyssey::refuse("Field holdings is not an object");
  for (const auto& f : raw->fields) {
    if (f.second.kind != odyssey::Value::Int) odyssey::refuse("Holding " + f.first + " must be a whole number");
    out.set(f.first, f.second.i);
  }
  return out;
}

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  Brokerage b;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "account") out.push_back(b.openAccount(o.str("name"), o.num("cash"), holdings(o)));
    else if (o.op == "limit")
      out.push_back(b.place(o.str("user"), o.str("side"), o.str("symbol"), o.num("qty"), o.isWhole("qty"), false, o.has("price") ? o.num("price") : 0, o.has("price") && o.isWhole("price")));
    else if (o.op == "market") out.push_back(b.place(o.str("user"), o.str("side"), o.str("symbol"), o.num("qty"), o.isWhole("qty"), true, 0, true));
    else if (o.op == "cancel") out.push_back(b.cancel(o.str("user"), o.str("order")));
    else if (o.op == "book") out.push_back(b.bookOf(o.str("symbol")));
    else if (o.op == "portfolio") out.push_back(b.portfolio(o.str("user")));
    else if (o.op == "fee") out.push_back(b.setFee(o.num("amount"), o.isWhole("amount")));
    else if (o.op == "fees") out.push_back(b.fees());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
