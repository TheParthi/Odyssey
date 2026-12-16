// Planted bug: the staff rule is checked the wrong way round, so on weekdays staff are kept off level 1 and visitors may use it.
// Parking Lot (lld-09): the reference design in C++.
// Spot sizes rank S < M < L; the spot-choosing rule is a swappable strategy.
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

const std::vector<std::string> ORDER = {"S", "M", "L"};
int rank(const std::string& size) {
  for (size_t i = 0; i < ORDER.size(); i++)
    if (ORDER[i] == size) return static_cast<int>(i);
  return -1;
}

struct Vehicle {
  std::string plate;
  std::string size;
  bool staff = false;
};

class Spot {
 public:
  std::string id;
  std::string size;
  std::optional<Vehicle> vehicle;
  Spot(std::string id, std::string size) : id(std::move(id)), size(std::move(size)) {}
  bool fits(const Vehicle& v) const { return !vehicle && rank(size) >= rank(v.size); }
};

class Level {
 public:
  long long number;
  std::vector<Spot> spots;
  Level(long long number, const std::string& layout) : number(number) {
    size_t k = 0;
    int i = 0;
    while (k < layout.size()) {
      unsigned char c = static_cast<unsigned char>(layout[k]);
      size_t len = c < 0x80 ? 1 : c < 0xE0 ? 2 : c < 0xF0 ? 3 : 4;
      std::string ch = layout.substr(k, len);  // one character, like JavaScript's [...layout]
      if (ch != "S" && ch != "M" && ch != "L") odyssey::refuse("Unknown spot size \"" + ch + "\"");
      spots.emplace_back("L" + std::to_string(number) + "-" + std::to_string(i + 1), ch);
      k += len;
      i++;
    }
  }
};

// The spot-choosing rule. Returns nullptr when nothing fits.
class SpotStrategy {
 public:
  virtual ~SpotStrategy() = default;
  virtual Spot* choose(const std::vector<Level*>& levels, const Vehicle& v) const = 0;
};

class FirstFit : public SpotStrategy {
 public:
  Spot* choose(const std::vector<Level*>& levels, const Vehicle& v) const override {
    for (Level* level : levels)
      for (Spot& s : level->spots)
        if (s.fits(v)) return &s;
    return nullptr;
  }
};

class BestFit : public SpotStrategy {
 public:
  Spot* choose(const std::vector<Level*>& levels, const Vehicle& v) const override {
    Spot* best = nullptr;
    for (Level* level : levels)
      for (Spot& s : level->spots)
        if (s.fits(v) && (best == nullptr || rank(s.size) < rank(best->size))) best = &s;
    return best;
  }
};

// On weekdays level 1 is for staff only: the levels a vehicle may use, before a strategy chooses.
class StaffRule {
 public:
  bool weekday = false;
  std::vector<Level*> levelsFor(std::vector<Level>& levels, const Vehicle& v) const {
    std::vector<Level*> open;
    for (Level& l : levels)
      if (!(weekday && v.staff) || l.number != 1) open.push_back(&l);
    return open;
  }
};

class ParkingLot {
 public:
  std::vector<Level> levels;
  std::unique_ptr<SpotStrategy> strategy = std::make_unique<BestFit>();
  StaffRule rule;
  explicit ParkingLot(std::vector<Level> levels) : levels(std::move(levels)) {}

  std::string park(const Vehicle& v) {
    if (parked.count(v.plate)) odyssey::refuse(v.plate + " is already parked");
    Spot* spot = strategy->choose(rule.levelsFor(levels, v), v);
    if (spot == nullptr) return "refused: no spot for " + v.size;
    spot->vehicle = v;
    parked[v.plate] = spot;
    return v.plate + " \xE2\x86\x92 " + spot->id + " (" + spot->size + ")";
  }
  std::string leave(const std::string& plate) {
    auto it = parked.find(plate);
    if (it == parked.end()) odyssey::refuse(plate + " is not parked here");
    Spot* spot = it->second;
    spot->vehicle.reset();
    parked.erase(it);
    return plate + " left " + spot->id;
  }
  std::string board() const {
    std::string out = "free";
    for (const std::string& size : ORDER) {
      long long n = 0;
      for (const Level& l : levels)
        for (const Spot& s : l.spots)
          if (s.size == size && !s.vehicle) n++;
      out += " " + size + ":" + std::to_string(n);
    }
    return out;
  }

 private:
  std::map<std::string, Spot*> parked;
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  std::unique_ptr<ParkingLot> lot;
  auto need = [&]() -> ParkingLot& {
    if (!lot) odyssey::refuse("Build the lot first");
    return *lot;
  };
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "lot") {
      std::vector<std::string> layouts = o.strings("levels");
      std::vector<Level> levels;
      for (size_t i = 0; i < layouts.size(); i++) levels.emplace_back(static_cast<long long>(i + 1), layouts[i]);
      lot = std::make_unique<ParkingLot>(std::move(levels));
      out.push_back("lot with " + std::to_string(layouts.size()) + " level(s)");
    } else if (o.op == "strategy") {
      if (o.str("name") == "best") need().strategy = std::make_unique<BestFit>();
      else need().strategy = std::make_unique<FirstFit>();
      out.push_back("strategy " + o.str("name"));
    } else if (o.op == "park") out.push_back(need().park(Vehicle{o.str("plate"), o.str("size"), o.has("staff") && o.boolean("staff")}));
    else if (o.op == "day") {
      bool weekday = o.has("weekday") && o.boolean("weekday");
      need().rule.weekday = weekday;
      out.push_back(weekday ? "weekday: level 1 staff only" : "weekend: all levels open");
    }
    else if (o.op == "leave") out.push_back(need().leave(o.str("plate")));
    else if (o.op == "board") out.push_back(need().board());
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
