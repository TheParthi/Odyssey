// Planted bug: the discount starts after 7 days instead of at 7, so an exactly one-week rental pays full price.
// Car Rental System (lld-18): the reference design in C++.
// Add-ons are decorators: each wraps a price quote and adds its own charge.
#include <algorithm>
#include <cmath>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

static long long daily(const string& type) {
  if (type == "economy") return 40;
  if (type == "suv") return 70;
  return 150;
}

static string carType(const string& s) {
  if (s != "economy" && s != "suv" && s != "luxury") odyssey::refuse("Unknown car type " + s);
  return s;
}

static bool isInteger(double x) { return std::isfinite(x) && x == std::floor(x); }

/** A price that can be wrapped by add-ons. */
class PriceQuote {
 public:
  virtual ~PriceQuote() = default;
  virtual long long cost(long long days) const = 0;
  virtual std::vector<string> parts(long long days) const = 0;
};

class DailyRate : public PriceQuote {
 public:
  explicit DailyRate(string type) : type(std::move(type)) {}
  long long cost(long long days) const override { return daily(type) * days; }
  std::vector<string> parts(long long days) const override { return {type + " " + to_string(cost(days))}; }

 private:
  string type;
};

/** Decorator: an add-on wraps another quote and adds its own charge. */
class AddOn : public PriceQuote {
 public:
  explicit AddOn(std::shared_ptr<PriceQuote> inner) : inner(std::move(inner)) {}
  long long cost(long long days) const override { return inner->cost(days) + extra(days); }
  std::vector<string> parts(long long days) const override {
    std::vector<string> out = inner->parts(days);
    out.push_back(label() + " " + to_string(extra(days)));
    return out;
  }

 protected:
  virtual string label() const = 0;
  virtual long long extra(long long days) const = 0;
  std::shared_ptr<PriceQuote> inner;
};

class Insurance : public AddOn {
 public:
  using AddOn::AddOn;

 protected:
  string label() const override { return "insurance"; }
  long long extra(long long days) const override { return 20 * days; }
};

class Gps : public AddOn {
 public:
  using AddOn::AddOn;

 protected:
  string label() const override { return "gps"; }
  long long extra(long long days) const override { return 5 * days; }
};

class ChildSeat : public AddOn {
 public:
  using AddOn::AddOn;

 protected:
  string label() const override { return "childseat"; }
  long long extra(long long) const override { return 10; }
};

/** Decorator around the whole chain: 10% off everything when the rental is 7 days or more. */
class LongRentalDiscount : public PriceQuote {
 public:
  explicit LongRentalDiscount(std::shared_ptr<PriceQuote> inner) : inner(std::move(inner)) {}
  long long cost(long long days) const override { return inner->cost(days) - off(days); }
  std::vector<string> parts(long long days) const override {
    std::vector<string> out = inner->parts(days);
    long long o = off(days);
    if (o != 0) out.push_back("discount -" + std::to_string(o));
    return out;
  }

 private:
  std::shared_ptr<PriceQuote> inner;
  long long off(long long days) const {
    return days > 7 ? static_cast<long long>(std::floor(static_cast<double>(inner->cost(days)) * 0.1 + 0.5)) : 0;
  }
};

/** Factory map: turns an add-on name into a wrapper. */
static std::shared_ptr<PriceQuote> wrapAddOn(const string& name, std::shared_ptr<PriceQuote> q) {
  if (name == "insurance") return std::make_shared<Insurance>(q);
  if (name == "gps") return std::make_shared<Gps>(q);
  if (name == "childseat") return std::make_shared<ChildSeat>(q);
  odyssey::refuse("Unknown add-on " + name);
}

struct Car {
  string plate;
  string type;
  bool inMaintenance = false;
};

struct Reservation {
  string id;
  Car* car;
  long long from;
  long long to;
  std::shared_ptr<PriceQuote> quote;
  string status = "reserved";
  long long days() const { return to - from; }
  bool blocks(long long f, long long t) const { return status != "returned" && from < t && f < to; }
};

class RentalService {
 public:
  string addCar(const string& plate, const string& type) {
    for (const auto& c : cars)
      if (c->plate == plate) odyssey::refuse("Car " + plate + " already exists");
    string t = carType(type);
    cars.push_back(std::make_unique<Car>(Car{plate, t}));
    return "car " + plate;
  }

  string reserve(const string& customer, const string& typeName, double fromD, double toD, const std::vector<string>& addons) {
    string type = carType(typeName);
    if (!isInteger(fromD) || !isInteger(toD) || toD <= fromD) odyssey::refuse("A rental is at least one day");
    long long from = static_cast<long long>(fromD);
    long long to = static_cast<long long>(toD);
    std::shared_ptr<PriceQuote> quote = std::make_shared<DailyRate>(type);
    for (const auto& a : addons) quote = wrapAddOn(a, quote);
    quote = std::make_shared<LongRentalDiscount>(quote);
    Car* car = nullptr;
    for (const auto& c : cars) {
      if (c->type != type || c->inMaintenance) continue;
      bool busy = false;
      for (const auto& r : reservations)
        if (r->car == c.get() && r->blocks(from, to)) busy = true;
      if (!busy) {
        car = c.get();
        break;
      }
    }
    if (car == nullptr) return "refused: no " + type + " free for days " + to_string(from) + "–" + to_string(to);
    auto r = std::make_unique<Reservation>();
    r->id = "K" + to_string(seq++);
    r->car = car;
    r->from = from;
    r->to = to;
    r->quote = quote;
    long long days = r->days();
    string id = r->id;
    reservations.push_back(std::move(r));
    std::vector<string> parts = quote->parts(days);
    string joined;
    for (size_t i = 0; i < parts.size(); i++) joined += (i > 0 ? " + " : "") + parts[i];
    return id + " for " + customer + ": " + car->plate + " (" + type + ") days " + to_string(from) + "–" + to_string(to) + ", " + to_string(quote->cost(days)) + " [" + joined + "]";
  }

  string pickup(const string& id) {
    Reservation& r = get(id);
    if (r.status != "reserved") return "refused: " + id + " is " + r.status;
    r.status = "picked-up";
    return id + " picked up " + r.car->plate;
  }

  string giveBack(const string& id, long long day) {
    Reservation& r = get(id);
    if (r.status != "picked-up") return "refused: " + id + " is " + r.status;
    r.status = "returned";
    long long base = r.quote->cost(r.days());
    long long late = std::max(0LL, day - r.to);
    // Late days cost one and a half times the car's daily rate (every daily rate is even, so this stays whole).
    long long fee = late * daily(r.car->type) * 3 / 2;
    return late == 0 ? id + " returned on time, total " + to_string(base) : id + " returned " + to_string(late) + " days late, total " + to_string(base + fee);
  }

  string maintenance(const string& plate) {
    for (auto& c : cars) {
      if (c->plate == plate) {
        c->inMaintenance = true;
        return plate + " in maintenance";
      }
    }
    odyssey::refuse("Unknown car " + plate);
  }

 private:
  std::vector<std::unique_ptr<Car>> cars;
  std::vector<std::unique_ptr<Reservation>> reservations;  // in booking order, like the JS Map
  long long seq = 1;

  Reservation& get(const string& id) {
    for (auto& r : reservations)
      if (r->id == id) return *r;
    odyssey::refuse("Unknown reservation " + id);
  }
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  RentalService svc;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "car") out.push_back(svc.addCar(o.str("plate"), o.str("type")));
    else if (o.op == "reserve") out.push_back(svc.reserve(o.str("customer"), o.str("type"), o.dbl("from"), o.dbl("to"), o.strings("addons")));
    else if (o.op == "pickup") out.push_back(svc.pickup(o.str("res")));
    else if (o.op == "return") out.push_back(svc.giveBack(o.str("res"), o.num("day")));
    else if (o.op == "maintenance") out.push_back(svc.maintenance(o.str("plate")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
