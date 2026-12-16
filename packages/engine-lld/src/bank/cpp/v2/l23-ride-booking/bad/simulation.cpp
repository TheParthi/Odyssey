// Planted bug: the rated strategy forgets the 3 km radius, so a far-away highly rated driver is sent.
// Ride Booking (lld-23): the reference design in C++.
// Matching and pricing are strategies; a trip moves accepted -> started -> completed, or cancelled.
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <memory>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

static bool isInteger(double x) { return std::isfinite(x) && x == std::floor(x); }

struct Point {
  long long x;
  long long y;
  /** City blocks: Manhattan distance in km. */
  long long distance(const Point& o) const { return std::llabs(x - o.x) + std::llabs(y - o.y); }
  string toString() const { return "(" + to_string(x) + "," + to_string(y) + ")"; }
};

class Driver {
 public:
  string id;
  Point at;
  string vehicle;
  bool available = true;
  Driver(string id, Point at, string vehicle) : id(std::move(id)), at(at), vehicle(std::move(vehicle)) {}
  // The average rating; a driver with none counts as 0.
  double average() const {
    if (ratings.empty()) return 0;
    long long sum = 0;
    for (long long r : ratings) sum += r;
    return static_cast<double>(sum) / static_cast<double>(ratings.size());
  }
  string rate(long long stars) {
    ratings.push_back(stars);
    long long sum = 0;
    for (long long r : ratings) sum += r;
    long long n = static_cast<long long>(ratings.size());
    // The average to one decimal, rounded half up like JavaScript's toFixed(1).
    long long tenths = (sum * 20 + n) / (2 * n);
    return id + " rated " + to_string(stars) + " (average " + to_string(tenths / 10) + "." + to_string(tenths % 10) + " from " + to_string(n) + ")";
  }

 private:
  std::vector<long long> ratings;
};

struct Trip {
  string id;
  string rider;
  Point pickup;
  Point drop;
  string vehicle;
  long long fare;
  Driver* driver;
  string state = "accepted";
  bool rated = false;
  std::vector<string> declined;  // a set of driver ids
  void decline(const string& driverId) {
    if (std::find(declined.begin(), declined.end(), driverId) == declined.end()) declined.push_back(driverId);
  }
};

/** Picks a driver for a pickup, or nullptr when none fits. */
class MatchingStrategy {
 public:
  virtual ~MatchingStrategy() = default;
  virtual Driver* match(const Point& pickup, const string& vehicle, const std::vector<std::unique_ptr<Driver>>& drivers, const std::vector<string>& exclude) const = 0;
};

class NearestDriver : public MatchingStrategy {
 public:
  Driver* match(const Point& pickup, const string& vehicle, const std::vector<std::unique_ptr<Driver>>& drivers, const std::vector<string>& exclude) const override {
    std::vector<Driver*> candidates;
    for (const auto& d : drivers)
      if (d->available && d->vehicle == vehicle && std::find(exclude.begin(), exclude.end(), d->id) == exclude.end()) candidates.push_back(d.get());
    std::stable_sort(candidates.begin(), candidates.end(), [&pickup](const Driver* a, const Driver* b) {
      long long da = a->at.distance(pickup);
      long long db = b->at.distance(pickup);
      if (da != db) return da < db;
      return a->id < b->id;
    });
    return candidates.empty() ? nullptr : candidates[0];
  }
};

/** Prices a trip. */
// Highest average rating among free drivers within 3 km (unrated counts as 0); ties nearest, then id.
class RatedWithinRadius : public MatchingStrategy {
 public:
  Driver* match(const Point& pickup, const string& vehicle, const std::vector<std::unique_ptr<Driver>>& drivers, const std::vector<string>& exclude) const override {
    std::vector<Driver*> candidates;
    for (const auto& d : drivers)
      if (d->available && d->vehicle == vehicle && std::find(exclude.begin(), exclude.end(), d->id) == exclude.end()) candidates.push_back(d.get());
    std::stable_sort(candidates.begin(), candidates.end(), [&pickup](const Driver* a, const Driver* b) {
      if (a->average() != b->average()) return a->average() > b->average();
      long long da = a->at.distance(pickup);
      long long db = b->at.distance(pickup);
      if (da != db) return da < db;
      return a->id < b->id;
    });
    return candidates.empty() ? nullptr : candidates[0];
  }
};

class PricingStrategy {
 public:
  virtual ~PricingStrategy() = default;
  virtual long long quote(const string& vehicle, long long km, long long surgePercent) const = 0;
};

class DistanceFare : public PricingStrategy {
 public:
  long long quote(const string& vehicle, long long km, long long surgePercent) const override {
    long long base;
    long long perKm;
    if (vehicle == "bike") {
      base = 20;
      perKm = 8;
    } else if (vehicle == "car") {
      base = 50;
      perKm = 15;
    } else {
      odyssey::refuse("Unknown vehicle " + vehicle);
    }
    // Math.round of a non-negative whole number divided by 100: halves round up.
    return ((base + perKm * km) * surgePercent + 50) / 100;
  }
};

class RideService {
 public:
  long long surgePercent = 100;

  RideService(std::unique_ptr<MatchingStrategy> matcher, std::unique_ptr<PricingStrategy> pricing) : matcher(std::move(matcher)), pricing(std::move(pricing)) {}
  void setMatcher(std::unique_ptr<MatchingStrategy> next) { matcher = std::move(next); }

  string addDriver(const string& id, Point at, const string& vehicle) {
    for (const auto& d : drivers)
      if (d->id == id) odyssey::refuse("Duplicate driver " + id);
    pricing->quote(vehicle, 0, 100);
    drivers.push_back(std::make_unique<Driver>(id, at, vehicle));
    return id + ": " + vehicle + " at " + at.toString();
  }

  string request(const string& rider, Point pickup, Point drop, const string& vehicle) {
    long long km = pickup.distance(drop);
    long long fare = pricing->quote(vehicle, km, surgePercent);
    Driver* driver = matcher->match(pickup, vehicle, drivers, {});
    if (driver == nullptr) return "refused: no available " + vehicle;
    driver->available = false;
    auto trip = std::make_unique<Trip>(Trip{"T" + to_string(trips.size() + 1), rider, pickup, drop, vehicle, fare, driver});
    string tid = trip->id;
    trips.push_back(std::move(trip));
    return tid + ": " + rider + " → " + driver->id + " (" + to_string(driver->at.distance(pickup)) + " km away), " + to_string(km) + " km trip, fare " + to_string(fare);
  }

  string start(const string& id) {
    Trip& t = trip(id);
    if (t.state != "accepted") return "refused: " + id + " is " + t.state;
    t.state = "started";
    t.driver->at = t.pickup;
    return id + " started";
  }

  string complete(const string& id) {
    Trip& t = trip(id);
    if (t.state == "accepted") return "refused: " + id + " has not started";
    if (t.state != "started") return "refused: " + id + " is " + t.state;
    t.state = "completed";
    t.driver->at = t.drop;
    t.driver->available = true;
    return id + " completed; " + t.rider + " pays " + to_string(t.fare) + "; " + t.driver->id + " now at " + t.drop.toString();
  }

  string cancel(const string& id, const string& by) {
    Trip& t = trip(id);
    if (by != t.rider && by != t.driver->id) odyssey::refuse(by + " is not on " + id);
    if (t.state == "started") return "refused: " + id + " already started";
    if (t.state != "accepted") return "refused: " + id + " is " + t.state;
    t.driver->available = true;
    if (by == t.rider) {
      t.state = "cancelled";
      return id + " cancelled by " + by + "; fee " + to_string(cancellationFee);
    }
    // A driver cancelling is not the rider's fault: find someone else, never the same driver again.
    t.decline(by);
    Driver* next = matcher->match(t.pickup, t.vehicle, drivers, t.declined);
    if (next == nullptr) {
      t.state = "cancelled";
      return id + ": " + by + " cancelled; no other " + t.vehicle + ", trip cancelled";
    }
    next->available = false;
    t.driver = next;
    return id + ": " + by + " cancelled; reassigned to " + next->id + " (" + to_string(next->at.distance(t.pickup)) + " km away)";
  }

  string rate(const string& id, double starsD) {
    if (!isInteger(starsD) || starsD < 1 || starsD > 5) odyssey::refuse("Stars must be 1 to 5");
    Trip& t = trip(id);
    if (t.state != "completed") return "refused: " + id + " is not completed";
    if (t.rated) return "refused: " + id + " was already rated";
    t.rated = true;
    return t.driver->rate(static_cast<long long>(starsD));
  }

 private:
  std::unique_ptr<MatchingStrategy> matcher;
  std::unique_ptr<PricingStrategy> pricing;
  std::vector<std::unique_ptr<Driver>> drivers;
  std::vector<std::unique_ptr<Trip>> trips;
  long long cancellationFee = 20;

  Trip& trip(const string& id) {
    for (auto& t : trips)
      if (t->id == id) return *t;
    odyssey::refuse("Unknown trip " + id);
  }
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  RideService service(std::make_unique<NearestDriver>(), std::make_unique<DistanceFare>());
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "matching") {
      string rule = o.str("rule");
      if (rule != "nearest" && rule != "rated") odyssey::refuse("Unknown matching rule " + rule);
      if (rule == "rated") service.setMatcher(std::make_unique<RatedWithinRadius>());
      else service.setMatcher(std::make_unique<NearestDriver>());
      out.push_back(string("matching: ") + (rule == "rated" ? "highest rated within 3 km" : "nearest"));
    } else if (o.op == "driver") out.push_back(service.addDriver(o.str("id"), Point{o.num("x"), o.num("y")}, o.str("vehicle")));
    else if (o.op == "surge") {
      double percent = o.dbl("percent");
      if (!isInteger(percent) || percent < 100 || percent > 300) odyssey::refuse("Surge must be 100 to 300 percent");
      service.surgePercent = static_cast<long long>(percent);
      out.push_back("surge " + to_string(service.surgePercent) + "%");
    } else if (o.op == "request") out.push_back(service.request(o.str("rider"), Point{o.num("x"), o.num("y")}, Point{o.num("toX"), o.num("toY")}, o.str("vehicle")));
    else if (o.op == "start") out.push_back(service.start(o.str("trip")));
    else if (o.op == "complete") out.push_back(service.complete(o.str("trip")));
    else if (o.op == "cancel") out.push_back(service.cancel(o.str("trip"), o.str("by")));
    else if (o.op == "rate") out.push_back(service.rate(o.str("trip"), o.dbl("stars")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
