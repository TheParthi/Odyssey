// Planted bug: entering fire mode adds the ground floor but keeps the cars' other stops, so cars still serve old calls.
// Elevator System (lld-10): the reference design in C++.
// Cars follow SCAN; hall calls go to the cheapest car chosen by a dispatcher.
#include <climits>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <memory>
#include <string>
#include <vector>

#include "odyssey.hpp"

// A number the way JavaScript's String(x) prints it, for the values the scenarios use.
static std::string js(double d) {
  if (d == std::floor(d) && std::fabs(d) < 1e15) return std::to_string(static_cast<long long>(d));
  char buf[40];
  for (int p = 1; p <= 17; p++) {
    std::snprintf(buf, sizeof buf, "%.*g", p, d);
    if (std::strtod(buf, nullptr) == d) break;
  }
  return buf;
}

class Elevator {
 public:
  std::string id;
  long long floor = 0;
  std::string direction = "idle";
  bool inService = true;
  std::vector<long long> stops;  // insertion order, like a JS Set

  explicit Elevator(std::string id_) : id(std::move(id_)) {}

  bool hasStop(long long f) const {
    for (long long s : stops)
      if (s == f) return true;
    return false;
  }
  void addStop(long long f) {
    if (!hasStop(f)) stops.push_back(f);
  }
  bool removeStop(long long f) {
    for (size_t i = 0; i < stops.size(); i++)
      if (stops[i] == f) {
        stops.erase(stops.begin() + static_cast<long>(i));
        return true;
      }
    return false;
  }

  // The direction it will move next: keep going while stops lie ahead (SCAN), else turn, else rest.
  std::string heading() const {
    if (stops.empty()) return "idle";
    bool above = false, below = false;
    for (long long s : stops) {
      if (s > floor) above = true;
      if (s < floor) below = true;
    }
    if (direction == "up" && above) return "up";
    if (direction == "down" && below) return "down";
    long long nearest = stops[0];
    for (long long s : stops) {
      long long ds = std::llabs(s - floor), dn = std::llabs(nearest - floor);
      if (ds < dn || (ds == dn && s < nearest)) nearest = s;
    }
    return nearest > floor ? "up" : "down";
  }

  // Moves one floor. Returns true (and the floor) if it opened.
  bool tick(long long& opened) {
    direction = heading();
    if (direction == "idle") return false;
    floor += direction == "up" ? 1 : -1;
    if (!removeStop(floor)) return false;
    if (stops.empty()) direction = "idle";
    opened = floor;
    return true;
  }
};

class Dispatcher {
 public:
  virtual ~Dispatcher() = default;
  virtual Elevator* pick(std::vector<Elevator>& cars, long long floor, long long floors) = 0;
};

// Cheapest car: distance if idle or already heading towards the floor; otherwise a turnaround penalty.
class NearestCarDispatcher : public Dispatcher {
 public:
  Elevator* pick(std::vector<Elevator>& cars, long long floor, long long floors) override {
    Elevator* best = nullptr;
    long long bestCost = LLONG_MAX;
    for (Elevator& car : cars) {
      if (!car.inService) continue;
      std::string h = car.heading();
      bool towards = h == "idle" || (h == "up" && floor >= car.floor) || (h == "down" && floor <= car.floor);
      long long cost = std::llabs(floor - car.floor) + (towards ? 0 : 2 * floors);
      if (cost < bestCost) {
        best = &car;
        bestCost = cost;
      }
    }
    return best;
  }
};

// Fire mode: every car in service heads for the ground floor, and calls and buttons are refused.
class FireMode {
 public:
  void enter(const std::vector<Elevator*>& cars) {
    for (Elevator* car : cars) {
      if (car->floor != 0) car->addStop(0);
    }
  }
  std::string refuse() const { return "refused: fire mode"; }
};

class Building {
 public:
  Building(long long floors_, long long count, std::unique_ptr<Dispatcher> d) : floors(floors_), dispatcher(std::move(d)) {
    for (long long i = 0; i < count; i++) cars.emplace_back("E" + std::to_string(i + 1));
  }

  std::string call(double floorValue) {
    long long floor = check(floorValue);
    if (fire) return fire->refuse();
    Elevator* car = dispatcher->pick(cars, floor, floors);
    if (car == nullptr) return "refused: no elevator available";
    if (car->floor == floor && car->stops.empty()) return "call " + std::to_string(floor) + " → " + car->id + " (already there)";
    car->addStop(floor);
    return "call " + std::to_string(floor) + " → " + car->id;
  }

  std::string go(const std::string& id, double floorValue) {
    long long floor = check(floorValue);
    Elevator& car = find(id);
    if (fire) return fire->refuse();
    if (!car.inService) return "refused: " + id + " is out of service";
    if (car.floor != floor) car.addStop(floor);
    return id + " button " + std::to_string(floor);
  }

  std::string setFire(bool on) {
    if (!on) {
      if (!fire) odyssey::refuse("The building is not in fire mode");
      fire.reset();
      return "fire mode off";
    }
    if (fire) return "already in fire mode";
    fire = std::make_unique<FireMode>();
    std::vector<Elevator*> inService;
    for (Elevator& car : cars)
      if (car.inService) inService.push_back(&car);
    fire->enter(inService);
    return "fire mode on";
  }

  std::string outage(const std::string& id) {
    Elevator& car = find(id);
    car.inService = false;
    std::vector<long long> moved = car.stops;
    car.stops.clear();
    car.direction = "idle";
    std::string moves;
    for (long long f : moved) {
      std::string result = call(static_cast<double>(f));
      std::string part;
      if (result.rfind("refused", 0) == 0) part = std::to_string(f) + " unassigned";
      else {
        size_t at = result.find("→ ");
        part = std::to_string(f) + " → " + (at == std::string::npos ? "" : result.substr(at + std::string("→ ").size()));
      }
      moves += (moves.empty() ? "" : ", ") + part;
    }
    return id + " out of service; " + (moved.empty() ? std::string("no stops") : "stops " + moves);
  }

  std::string step(double timesValue) {
    if (timesValue != std::floor(timesValue) || std::isinf(timesValue) || timesValue < 1) odyssey::refuse("Steps must be a positive whole number");
    long long times = static_cast<long long>(timesValue);
    std::string events;
    for (long long i = 0; i < times; i++) {
      time += 1;
      for (Elevator& car : cars) {
        long long opened = 0;
        if (car.tick(opened)) events += (events.empty() ? "" : "; ") + ("t" + std::to_string(time) + ": " + car.id + " opens at " + std::to_string(opened));
      }
    }
    std::string status;
    for (const Elevator& c : cars) status += (status.empty() ? "" : ", ") + (c.id + "@" + std::to_string(c.floor) + " " + (c.inService ? c.direction : std::string("out")));
    return (events.empty() ? std::string("no stops") : events) + " | " + status;
  }

 private:
  std::unique_ptr<FireMode> fire;
  long long floors;
  std::unique_ptr<Dispatcher> dispatcher;
  long long time = 0;
  std::vector<Elevator> cars;

  long long check(double floor) const {
    if (floor != std::floor(floor) || std::isinf(floor) || floor < 0 || floor >= static_cast<double>(floors))
      odyssey::refuse("Floor " + js(floor) + " is outside 0.." + std::to_string(floors - 1));
    return static_cast<long long>(floor);
  }
  Elevator& find(const std::string& id) {
    for (Elevator& c : cars)
      if (c.id == id) return c;
    odyssey::refuse("Unknown elevator " + id);
  }
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  std::unique_ptr<Building> b;
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op != "building" && o.op != "call" && o.op != "go" && o.op != "outage" && o.op != "step" && o.op != "fire") odyssey::refuse("Unknown operation " + o.op);
    if (o.op == "building") {
      b = std::make_unique<Building>(o.num("floors"), o.num("cars"), std::make_unique<NearestCarDispatcher>());
      out.push_back(js(o.dbl("floors")) + " floors, " + js(o.dbl("cars")) + " car(s)");
      continue;
    }
    if (!b) odyssey::refuse("Create the building first");
    if (o.op == "call") out.push_back(b->call(o.dbl("floor")));
    else if (o.op == "go") out.push_back(b->go(o.str("car"), o.dbl("floor")));
    else if (o.op == "fire") out.push_back(b->setFire(o.has("on") && o.boolean("on")));
    else if (o.op == "outage") out.push_back(b->outage(o.str("car")));
    else out.push_back(b->step(o.dbl("times")));
  }
  return out;
}
