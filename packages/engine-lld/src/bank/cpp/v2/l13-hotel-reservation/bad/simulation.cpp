// Planted bug: the checkout total is recomputed from the first night rate, so weekend nights are lost from the final bill.
// Hotel Reservation (lld-13): the reference design in C++.
// Stays are half-open day ranges [from, to); a reservation moves booked -> checked-in -> checked-out, or is cancelled.
#include <cmath>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

class RateCard {
 public:
  std::string parse(const std::string& type) const {
    if (type != "single" && type != "double" && type != "suite") odyssey::refuse("Unknown room type " + type);
    return type;
  }
  long long rate(const std::string& type) const {
    if (type == "single") return 100;
    if (type == "double") return 150;
    return 300;
  }
  // The price of one night: a weekend night is a fifth more.
  long long price(const std::string& type, long long night) const {
    long long base = rate(type);
    return weekend.count(night) ? base * 6 / 5 : base;
  }
  long long stay(const std::string& type, long long from, long long to) const {
    long long total = 0;
    for (long long night = from; night < to; night++) total += price(type, night);
    return total;
  }
  std::set<long long> weekend;  // the days whose night costs 20% more
};

struct Room {
  std::string no;
  std::string type;
};

class Reservation {
 public:
  std::string id;
  std::string guest;
  const Room* room;
  long long from;
  long long to;
  long long nightly;
  long long total;
  std::string status = "booked";

  Reservation(std::string id_, std::string guest_, const Room* room_, long long from_, long long to_, long long nightly_, long long total_)
      : id(std::move(id_)), guest(std::move(guest_)), room(room_), from(from_), to(to_), nightly(nightly_), total(total_) {}
  long long nights() const { return to - from; }
  bool overlaps(long long f, long long t) const { return status != "cancelled" && status != "checked-out" && from < t && f < to; }
};

class TwoDayPolicy {
 public:
  long long fee(const Reservation& r, long long day) const { return r.from - day >= 2 ? 0 : r.nightly; }
};

static bool whole(double d) { return d == std::floor(d) && !std::isinf(d); }

class Hotel {
 public:
  Hotel(RateCard r, TwoDayPolicy p) : rates(r), policy(p) {}

  RateCard& rateCard() { return rates; }

  std::string addRoom(const std::string& no, const std::string& type) {
    for (const auto& r : rooms)
      if (r->no == no) odyssey::refuse("Room " + no + " already exists");
    std::string parsed = rates.parse(type);
    rooms.push_back(std::make_unique<Room>(Room{no, parsed}));
    return "room " + no;
  }

  std::vector<const Room*> freeRooms(const std::string& type, double from, double to) const {
    if (!whole(from) || !whole(to) || to <= from) odyssey::refuse("Stay must be at least one night");
    std::vector<const Room*> free;
    for (const auto& room : rooms) {
      if (room->type != type) continue;
      bool busy = false;
      for (const auto& r : reservations)
        if (r->room == room.get() && r->overlaps(static_cast<long long>(from), static_cast<long long>(to))) busy = true;
      if (!busy) free.push_back(room.get());
    }
    return free;
  }

  std::string reserve(const std::string& guest, const std::string& typeName, double fromValue, double toValue) {
    std::string type = rates.parse(typeName);
    std::vector<const Room*> free = freeRooms(type, fromValue, toValue);
    long long from = static_cast<long long>(fromValue), to = static_cast<long long>(toValue);
    std::string days = std::to_string(from) + "–" + std::to_string(to);
    if (free.empty()) return "refused: no " + type + " free for days " + days;
    const Room* room = free[0];
    reservations.push_back(std::make_unique<Reservation>("R" + std::to_string(seq++), guest, room, from, to, rates.price(type, from), rates.stay(type, from, to)));
    const Reservation& r = *reservations.back();
    return r.id + ": room " + room->no + " (" + type + ") days " + days + ", " + std::to_string(r.nights()) + " nights, " + std::to_string(r.total);
  }

  std::string available(const std::string& typeName, double from, double to) const {
    return std::to_string(freeRooms(rates.parse(typeName), from, to).size()) + " free";
  }

  std::string cancel(const std::string& id, long long day) {
    Reservation& r = get(id);
    if (r.status != "booked") return "refused: " + id + " is " + r.status;
    r.status = "cancelled";
    return id + " cancelled, fee " + std::to_string(policy.fee(r, day));
  }

  std::string checkIn(const std::string& id, long long day) {
    Reservation& r = get(id);
    if (r.status != "booked") return "refused: " + id + " is " + r.status;
    if (day != r.from) return "refused: " + id + " starts on day " + std::to_string(r.from);
    r.status = "checked-in";
    return id + " checked in";
  }

  std::string checkOut(const std::string& id) {
    Reservation& r = get(id);
    if (r.status != "checked-in") return "refused: " + id + " is " + r.status;
    r.status = "checked-out";
    return id + " checked out, total " + std::to_string(r.nights() * r.nightly);
  }

  Reservation& get(const std::string& id) {
    for (auto& r : reservations)
      if (r->id == id) return *r;
    odyssey::refuse("Unknown reservation " + id);
  }

 private:
  RateCard rates;
  TwoDayPolicy policy;
  std::vector<std::unique_ptr<Room>> rooms;
  std::vector<std::unique_ptr<Reservation>> reservations;  // insertion order
  long long seq = 1;
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  Hotel hotel{RateCard(), TwoDayPolicy()};
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "weekend") {
      std::string days;
      for (long long d : o.nums("days")) {
        hotel.rateCard().weekend.insert(d);
        days += (days.empty() ? "" : ", ") + std::to_string(d);
      }
      out.push_back("weekend nights " + days);
    } else if (o.op == "room") out.push_back(hotel.addRoom(o.str("no"), o.str("type")));
    else if (o.op == "reserve") out.push_back(hotel.reserve(o.str("guest"), o.str("type"), o.dbl("from"), o.dbl("to")));
    else if (o.op == "available") out.push_back(hotel.available(o.str("type"), o.dbl("from"), o.dbl("to")));
    else if (o.op == "cancel") out.push_back(hotel.cancel(o.str("res"), o.num("day")));
    else if (o.op == "checkin") out.push_back(hotel.checkIn(o.str("res"), o.num("day")));
    else if (o.op == "checkout") out.push_back(hotel.checkOut(o.str("res")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
