// Planted bug: the ranking compares size before floor, so a smaller room on another floor still beats one on the organiser's floor.
// Meeting Room Booking (lld-19): the reference design in C++.
// Room rules are specifications that combine with And, so new criteria need no new selection code.
#include <algorithm>
#include <cctype>
#include <cmath>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

static string pad2(long long n) {
  string s = to_string(n);
  return s.size() < 2 ? "0" + s : s;
}

static string hhmm(long long m) { return pad2(m / 60) + ":" + pad2(m % 60); }

static string item(const string& s) {
  string out = s;
  for (char& c : out) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
  return out;
}

static bool isInteger(double x) { return std::isfinite(x) && x == std::floor(x); }

static string join(const std::vector<string>& parts, const string& sep) {
  string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i > 0 ? sep : "") + parts[i];
  return out;
}

struct Room {
  string name;
  long long capacity;
  std::vector<string> equipment;  // a set: each item once
  long long floor = 0;
  bool has(const string& x) const { return std::find(equipment.begin(), equipment.end(), x) != equipment.end(); }
};

/** A criterion a room meets or not. */
class RoomSpec {
 public:
  virtual ~RoomSpec() = default;
  virtual bool matches(const Room& room) const = 0;
};

class CapacitySpec : public RoomSpec {
 public:
  explicit CapacitySpec(long long people) : people(people) {}
  bool matches(const Room& room) const override { return room.capacity >= people; }

 private:
  long long people;
};

class EquipmentSpec : public RoomSpec {
 public:
  explicit EquipmentSpec(string name) : itemName(std::move(name)) {}
  bool matches(const Room& room) const override { return room.has(item(itemName)); }

 private:
  string itemName;
};

class AndSpec : public RoomSpec {
 public:
  explicit AndSpec(std::vector<std::unique_ptr<RoomSpec>> specs) : specs(std::move(specs)) {}
  bool matches(const Room& room) const override {
    for (const auto& s : specs)
      if (!s->matches(room)) return false;
    return true;
  }

 private:
  std::vector<std::unique_ptr<RoomSpec>> specs;
};

struct Meeting {
  string id;
  string organizer;
  std::vector<string> people;
  Room* room;
  long long start;
  long long end;
  bool cancelled = false;
  bool overlaps(long long s, long long e) const { return !cancelled && start < e && s < end; }
  bool includes(const string& p) const { return std::find(people.begin(), people.end(), p) != people.end(); }
};

// Ranking strategy: rooms on the organiser's floor first, then the smallest, then by name.
class FloorFirstRanking {
 public:
  explicit FloorFirstRanking(std::optional<long long> floor) : floor(floor) {}
  bool before(const Room* a, const Room* b) const {
    if (a->capacity != b->capacity) return a->capacity < b->capacity;
    if (near(a) != near(b)) return near(a) < near(b);
    return a->name < b->name;
  }

 private:
  std::optional<long long> floor;
  int near(const Room* r) const { return floor && r->floor == *floor ? 0 : 1; }
};

class Scheduler {
 public:
  string addRoom(const string& name, double capacityD, const std::vector<string>& equipment, double floorD) {
    if (!isInteger(floorD) || floorD < 0) odyssey::refuse("Floor must be a whole number");
    for (const auto& r : rooms)
      if (r->name == name) odyssey::refuse("Room " + name + " already exists");
    if (!isInteger(capacityD) || capacityD < 1) odyssey::refuse("Capacity must be at least 1");
    auto room = std::make_unique<Room>();
    room->name = name;
    room->capacity = static_cast<long long>(capacityD);
    room->floor = static_cast<long long>(floorD);
    for (const auto& e : equipment)
      if (!room->has(item(e))) room->equipment.push_back(item(e));
    rooms.push_back(std::move(room));
    return "room " + name;
  }

  string book(const string& organizer, const std::vector<string>& attendees, double startD, double endD, const std::vector<string>& needs, std::optional<long long> floor) {
    FloorFirstRanking ranking(floor);
    if (!isInteger(startD) || !isInteger(endD) || endD <= startD) odyssey::refuse("Meeting must end after it starts");
    long long start = static_cast<long long>(startD);
    long long end = static_cast<long long>(endD);
    std::vector<string> people{organizer};
    for (const auto& a : attendees)
      if (a != organizer) people.push_back(a);
    // People cannot be in two meetings at once, whichever room.
    for (const auto& person : people)
      for (const auto& m : meetings)
        if (m->overlaps(start, end) && m->includes(person)) return "refused: " + person + " is busy (" + m->id + ")";
    std::vector<std::unique_ptr<RoomSpec>> specs;
    specs.push_back(std::make_unique<CapacitySpec>(static_cast<long long>(people.size())));
    for (const auto& n : needs) specs.push_back(std::make_unique<EquipmentSpec>(n));
    AndSpec spec(std::move(specs));
    std::vector<Room*> candidates;
    for (const auto& r : rooms) {
      if (!spec.matches(*r)) continue;
      bool taken = false;
      for (const auto& m : meetings)
        if (m->room == r.get() && m->overlaps(start, end)) taken = true;
      if (!taken) candidates.push_back(r.get());
    }
    std::stable_sort(candidates.begin(), candidates.end(), [&ranking](const Room* a, const Room* b) {
      return ranking.before(a, b);
    });
    string when = hhmm(start) + "–" + hhmm(end);
    if (candidates.empty())
      return "refused: no room for " + to_string(people.size()) + " people" + (needs.empty() ? "" : " with " + join(needs, ", ")) + " at " + when;
    Room* room = candidates[0];
    auto m = std::make_unique<Meeting>();
    m->id = "M" + to_string(meetings.size() + 1);
    m->organizer = organizer;
    m->people = people;
    m->room = room;
    m->start = start;
    m->end = end;
    string id = m->id;
    meetings.push_back(std::move(m));
    return id + ": " + room->name + " " + when + ", " + to_string(people.size()) + " people";
  }

  string cancel(const string& id, const string& by) {
    Meeting* m = nullptr;
    for (auto& x : meetings)
      if (x->id == id) {
        m = x.get();
        break;
      }
    if (m == nullptr) odyssey::refuse("Unknown meeting " + id);
    if (m->cancelled) return "refused: " + id + " already cancelled";
    if (m->organizer != by) return "refused: only " + m->organizer + " can cancel " + id;
    m->cancelled = true;
    return id + " cancelled (" + to_string(m->people.size() - 1) + " attendees notified)";
  }

  string schedule(const string& roomName) {
    Room* room = nullptr;
    for (auto& r : rooms)
      if (r->name == roomName) {
        room = r.get();
        break;
      }
    if (room == nullptr) odyssey::refuse("Unknown room " + roomName);
    std::vector<Meeting*> list;
    for (auto& m : meetings)
      if (m->room == room && !m->cancelled) list.push_back(m.get());
    std::stable_sort(list.begin(), list.end(), [](const Meeting* a, const Meeting* b) { return a->start < b->start; });
    std::vector<string> parts;
    for (const Meeting* m : list) parts.push_back(m->id + " " + hhmm(m->start) + "–" + hhmm(m->end));
    return roomName + ": " + (parts.empty() ? string("free all day") : join(parts, ", "));
  }

 private:
  std::vector<std::unique_ptr<Room>> rooms;
  std::vector<std::unique_ptr<Meeting>> meetings;
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  Scheduler s;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "room") out.push_back(s.addRoom(o.str("name"), o.dbl("capacity"), o.strings("equipment"), o.has("floor") ? o.dbl("floor") : 0.0));
    else if (o.op == "book") out.push_back(s.book(o.str("organizer"), o.strings("attendees"), o.dbl("start"), o.dbl("end"), o.strings("needs"), o.has("floor") ? std::optional<long long>(o.num("floor")) : std::nullopt));
    else if (o.op == "cancel") out.push_back(s.cancel(o.str("meeting"), o.str("by")));
    else if (o.op == "schedule") out.push_back(s.schedule(o.str("room")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
