// Planted bug: listing a charity auction switches the whole house to hard close, so ordinary auctions lose anti-sniping too.
// Online Auction (lld-25): the reference design in C++.
#include <algorithm>
#include <cmath>
#include <memory>
#include <optional>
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

/** A proxy bid: the most this bidder is willing to pay. The visible price is computed, never the max itself. */
struct Bid {
  string bidder;
  long long max;
  long long at;
  bool beats(const Bid& other) const { return max > other.max; }
};

/** Observer: told when a bidder is outbid; returns the notice. */
class AuctionListener {
 public:
  virtual ~AuctionListener() = default;
  virtual string onOutbid(const string& auctionId, const string& bidder) const = 0;
};

class OutbidNotifier : public AuctionListener {
 public:
  string onOutbid(const string& auctionId, const string& bidder) const override { return "notify " + bidder + ": outbid on " + auctionId; }
};

/** Decides the closing time after a bid. */
class ExtensionPolicy {
 public:
  virtual ~ExtensionPolicy() = default;
  virtual long long newClose(long long closesAt, long long bidAt) const = 0;
};

class AntiSnipe : public ExtensionPolicy {
 public:
  explicit AntiSnipe(long long window) : window(window) {}
  long long newClose(long long closesAt, long long bidAt) const override {
    return bidAt >= closesAt - window ? std::max(closesAt, bidAt + window) : closesAt;
  }

 private:
  long long window;
};

/** The message for a placed bid, and who was outbid (if anyone). */
struct PlaceResult {
  string text;
  optional<string> outbid;
};

static bool okNumber(double n) { return isInteger(n) && n >= 0; }

// Charity auctions close exactly on time: a late bid never moves the close.
class NoExtension : public ExtensionPolicy {
 public:
  long long newClose(long long closesAt, long long) const override { return closesAt; }
};

class Auction {
 public:
  std::vector<Bid> bids;
  optional<Bid> leader;
  bool closed = false;
  string id;
  string seller;
  string item;
  long long start;
  long long step;
  long long reserve;
  long long opensAt;
  long long closesAt;
  long long price;
  std::shared_ptr<ExtensionPolicy> policy;  // the auction's own closing rule (charity: hard close), or none
  /** True when every price and time given was a whole number of at least 0 (checked when listed). */
  bool wholeNumbers;

  Auction(string id, string seller, string item, double start, double step, double reserve, double opensAt, double closesAt)
      : id(std::move(id)), seller(std::move(seller)), item(std::move(item)) {
    wholeNumbers = okNumber(start) && okNumber(step) && okNumber(reserve) && okNumber(opensAt) && okNumber(closesAt);
    this->start = static_cast<long long>(start);
    this->step = static_cast<long long>(step);
    this->reserve = static_cast<long long>(reserve);
    this->opensAt = static_cast<long long>(opensAt);
    this->closesAt = static_cast<long long>(closesAt);
    price = this->start;
  }

  long long minimumNext() const { return !leader ? start : price + step; }

  /** Applies a valid bid from someone who is not the current leader. */
  PlaceResult place(const Bid& bid) {
    bids.push_back(bid);
    if (!leader) {
      leader = bid;
      return PlaceResult{bid.bidder + " leads at " + to_string(price), std::nullopt};
    }
    Bid lead = *leader;
    if (bid.beats(lead)) {
      leader = bid;
      price = std::min(bid.max, lead.max + step);
      return PlaceResult{bid.bidder + " leads at " + to_string(price), lead.bidder};
    }
    // The leader's proxy answers automatically, one step above the challenger, capped at the leader's max. Ties go to the earlier bid.
    price = std::min(lead.max, bid.max + step);
    return PlaceResult{lead.bidder + " still leads at " + to_string(price) + " (" + bid.bidder + " outbid by proxy)", std::nullopt};
  }

  string raise(const Bid& bid) {
    bids.push_back(bid);
    leader = bid;
    return bid.bidder + " raised own max; price stays " + to_string(price);
  }

  string close() {
    closed = true;
    if (!leader) return id + " unsold (no bids)";
    if (price < reserve) return id + " unsold (reserve " + to_string(reserve) + " not met at " + to_string(price) + ")";
    return id + " sold to " + leader->bidder + " for " + to_string(price);
  }
};

class AuctionHouse {
 public:
  AuctionHouse(std::vector<std::unique_ptr<AuctionListener>> listeners, std::unique_ptr<ExtensionPolicy> extension)
      : listeners(std::move(listeners)), extension(std::move(extension)) {}

  string list(std::unique_ptr<Auction> a) {
    if (a->policy) extension = std::make_unique<NoExtension>();
    for (const auto& x : auctions)
      if (x->id == a->id) odyssey::refuse("Duplicate auction " + a->id);
    if (!a->wholeNumbers) odyssey::refuse("Prices and times must be whole numbers of at least 0");
    if (a->start < 1 || a->step < 1) odyssey::refuse("Start price and step must be at least 1");
    if (a->closesAt <= a->opensAt) odyssey::refuse("An auction must close after it opens");
    string text = a->id + ": " + a->item + " by " + a->seller + ", from " + to_string(a->start) + " (step " + to_string(a->step) + "), open " + to_string(a->opensAt) + "–" + to_string(a->closesAt) + (a->reserve > 0 ? ", reserve set" : "") + (a->policy ? ", hard close" : "");
    auctions.push_back(std::move(a));
    return text;
  }

  string bid(const string& id, const string& bidder, double maxD, double atD) {
    long long at = advance(atD);
    if (!isInteger(maxD) || maxD < 1) odyssey::refuse("A bid must be a positive whole number");
    long long max = static_cast<long long>(maxD);
    Auction& a = find(id);
    if (a.closed || at >= a.closesAt) return "refused: " + id + " is closed";
    if (at < a.opensAt) return "refused: " + id + " opens at " + to_string(a.opensAt);
    if (bidder == a.seller) return "refused: sellers cannot bid on their own auction";
    string text;
    if (a.leader && a.leader->bidder == bidder) {
      if (max <= a.leader->max) return "refused: " + bidder + " already leads with a higher max";
      text = a.raise(Bid{bidder, max, at});
    } else {
      if (max < a.minimumNext()) return "refused: bid must be at least " + to_string(a.minimumNext());
      PlaceResult placed = a.place(Bid{bidder, max, at});
      text = placed.text;
      if (placed.outbid) {
        std::vector<string> parts{text};
        for (const auto& l : listeners) parts.push_back(l->onOutbid(id, *placed.outbid));
        text = join(parts, " | ");
      }
    }
    long long close = (a.policy ? a.policy.get() : extension.get())->newClose(a.closesAt, at);
    if (close != a.closesAt) {
      a.closesAt = close;
      text += " | closes at " + to_string(close) + " (extended)";
    }
    return id + ": " + text;
  }

  string tick(double atD) {
    long long at = advance(atD);
    std::vector<Auction*> due;
    for (auto& a : auctions)
      if (!a->closed && a->closesAt <= at) due.push_back(a.get());
    std::vector<string> parts;
    for (Auction* a : due) parts.push_back(a->close());
    return due.empty() ? "no auctions closed" : join(parts, " | ");
  }

 private:
  std::vector<std::unique_ptr<Auction>> auctions;
  long long clock = 0;
  std::vector<std::unique_ptr<AuctionListener>> listeners;
  std::unique_ptr<ExtensionPolicy> extension;

  long long advance(double at) {
    if (!isInteger(at) || at < static_cast<double>(clock)) odyssey::refuse("Time must not go backwards");
    clock = static_cast<long long>(at);
    return clock;
  }
  Auction& find(const string& id) {
    for (auto& a : auctions)
      if (a->id == id) return *a;
    odyssey::refuse("Unknown auction " + id);
  }
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  std::vector<std::unique_ptr<AuctionListener>> listeners;
  listeners.push_back(std::make_unique<OutbidNotifier>());
  AuctionHouse house(std::move(listeners), std::make_unique<AntiSnipe>(5));
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "list") {
      auto a = std::make_unique<Auction>(o.str("id"), o.str("seller"), o.str("item"), o.dbl("start"), o.dbl("step"), o.dbl("reserve"), o.dbl("opensAt"), o.dbl("closesAt"));
      if (o.has("charity") && o.boolean("charity")) a->policy = std::make_shared<NoExtension>();
      out.push_back(house.list(std::move(a)));
    } else if (o.op == "bid") out.push_back(house.bid(o.str("auction"), o.str("bidder"), o.dbl("max"), o.dbl("at")));
    else if (o.op == "tick") out.push_back(house.tick(o.dbl("at")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
