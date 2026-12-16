// Planted bug: the gold members' part of the queue is taken from the whole waitlist, so a gold passenger waiting for another cabin is promoted into this one.
// Airline Reservation (lld-24): the reference design in C++.
// Seat assignment and refunds are strategies; a freed seat goes to the first passenger waiting for that cabin.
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

class Booking;
class Flight;

struct Seat {
  string code;
  long long row;
  string cabin;
  bool window;
  Booking* holder = nullptr;
  bool isFree() const { return holder == nullptr; }
};

class Flight {
 public:
  string id;
  string route;
  long long economyFare;
  std::vector<std::unique_ptr<Seat>> seats;
  std::vector<Booking*> waitlist;

  Flight(string id, string route, double rows, double business, double width, long long economyFare)
      : id(std::move(id)), route(std::move(route)), economyFare(economyFare) {
    if (!isInteger(width) || width < 2 || width > 6) odyssey::refuse("Width must be 2 to 6 seats");
    if (!isInteger(rows) || rows < 1 || !isInteger(business) || business < 0 || business > rows) odyssey::refuse("Rows and business rows do not fit");
    string letters = string("ABCDEF").substr(0, static_cast<size_t>(width));
    long long nRows = static_cast<long long>(rows);
    long long nBiz = static_cast<long long>(business);
    for (long long r = 1; r <= nRows; r += 1)
      for (size_t i = 0; i < letters.size(); i++)
        seats.push_back(std::make_unique<Seat>(Seat{to_string(r) + letters[i], r, r <= nBiz ? "business" : "economy", i == 0 || i == letters.size() - 1}));
  }
  long long fare(const string& cabin) const { return cabin == "business" ? economyFare * 3 : economyFare; }
  Seat& seat(const string& code) {
    for (auto& s : seats)
      if (s->code == code) return *s;
    odyssey::refuse("No seat " + code + " on " + id);
  }
};

class Booking {
 public:
  string id;
  string passenger;
  Flight* flight;
  string cabin;
  string status = "confirmed";
  long long paid = 0;
  Seat* seat = nullptr;
  bool gold = false;  // a gold member jumps the waitlist
  Booking(string id, string passenger, Flight* flight, string cabin) : id(std::move(id)), passenger(std::move(passenger)), flight(flight), cabin(std::move(cabin)) {}
  void confirm(Seat* s) {
    s->holder = this;
    seat = s;
    status = "confirmed";
    paid = flight->fare(s->cabin);
  }
};

/** Chooses a free seat in a cabin when the passenger did not pick one; nullptr when the cabin is full. */
class SeatAssignment {
 public:
  virtual ~SeatAssignment() = default;
  virtual Seat* pick(Flight& flight, const string& cabin) const = 0;
};

class WindowFirst : public SeatAssignment {
 public:
  Seat* pick(Flight& flight, const string& cabin) const override {
    std::vector<Seat*> free;
    for (auto& s : flight.seats)
      if (s->cabin == cabin && s->isFree()) free.push_back(s.get());
    for (Seat* s : free)
      if (s->window) return s;
    return free.empty() ? nullptr : free[0];
  }
};

/** How much of the paid amount is returned on cancellation. */
class RefundPolicy {
 public:
  virtual ~RefundPolicy() = default;
  virtual long long percent(long long daysBefore) const = 0;
};

class TieredRefund : public RefundPolicy {
 public:
  long long percent(long long daysBefore) const override {
    if (daysBefore >= 7) return 100;
    return daysBefore >= 1 ? 50 : 0;
  }
};

class ReservationSystem {
 public:
  ReservationSystem(std::unique_ptr<SeatAssignment> assignment, std::unique_ptr<RefundPolicy> refunds) : assignment(std::move(assignment)), refunds(std::move(refunds)) {}

  string addFlight(std::unique_ptr<Flight> f) {
    for (const auto& x : flights)
      if (x->id == f->id) odyssey::refuse("Duplicate flight " + f->id);
    long long biz = 0;
    for (const auto& s : f->seats)
      if (s->cabin == "business") biz++;
    string text = f->id + " " + f->route + ": " + to_string(f->seats.size()) + " seats (" + to_string(biz) + " business), economy " + to_string(f->fare("economy")) + ", business " + to_string(f->fare("business"));
    flights.push_back(std::move(f));
    return text;
  }

  string book(const string& passenger, const string& flightId, const optional<string>& seatCode, const optional<string>& cabin, const optional<string>& tier) {
    Flight& f = flight(flightId);
    if (tier && *tier != "gold" && *tier != "standard") odyssey::refuse("Unknown tier " + *tier);
    if (seatCode.has_value() == cabin.has_value()) odyssey::refuse("Give either a seat or a cabin");
    Seat* chosen = seatCode ? &f.seat(*seatCode) : nullptr;
    Booking* existing = nullptr;
    for (auto& b : bookings)
      if (b->flight == &f && b->passenger == passenger && b->status != "cancelled") {
        existing = b.get();
        break;
      }
    if (existing != nullptr) return "refused: " + passenger + " is already booked on " + f.id + " (" + existing->id + ")";
    if (chosen != nullptr && !chosen->isFree()) return "refused: seat " + chosen->code + " on " + f.id + " is taken";
    string wanted = chosen != nullptr ? chosen->cabin : cabin ? *cabin : "economy";
    bookings.push_back(std::make_unique<Booking>("B" + to_string(bookings.size() + 1), passenger, &f, wanted));
    Booking* booking = bookings.back().get();
    booking->gold = tier && *tier == "gold";
    Seat* seat = chosen != nullptr ? chosen : assignment->pick(f, wanted);
    if (seat == nullptr) {
      // Full cabin: join the queue; nothing is charged until a seat is confirmed.
      booking->status = "waitlisted";
      f.waitlist.push_back(booking);
      std::vector<Booking*> q = queue(f, wanted);
      long long position = std::find(q.begin(), q.end(), booking) - q.begin() + 1;
      return booking->id + ": " + passenger + " waitlisted on " + f.id + " " + wanted + " (position " + to_string(position) + ")";
    }
    booking->confirm(seat);
    return booking->id + ": " + passenger + " on " + f.id + " seat " + seat->code + " (" + wanted + ", " + to_string(booking->paid) + ")";
  }

  string change(const string& id, const string& code) {
    Booking& b = booking(id);
    if (b.status != "confirmed" || b.seat == nullptr) return "refused: " + id + " is " + b.status;
    Seat& target = b.flight->seat(code);
    if (!target.isFree()) return "refused: seat " + code + " on " + b.flight->id + " is taken";
    if (b.cabin == "business" && target.cabin == "economy") return "refused: " + id + " cannot move from business to economy online";
    string from = b.seat->code;
    long long extra = b.flight->fare(target.cabin) - b.flight->fare(b.cabin);
    Seat* vacated = b.seat;
    vacated->holder = nullptr;
    target.holder = &b;
    b.seat = &target;
    b.paid += extra;
    string was = b.cabin;
    b.cabin = target.cabin;
    std::vector<string> parts;
    parts.push_back(extra > 0 ? id + ": seat " + from + " → " + code + " (upgrade from " + was + ", paid " + to_string(extra) + ")" : id + ": seat " + from + " → " + code);
    for (const auto& n : promote(*b.flight, vacated->cabin)) parts.push_back(n);
    return join(parts, " | ");
  }

  string cancel(const string& id, double daysD) {
    if (!isInteger(daysD) || daysD < 0) odyssey::refuse("Days before departure must be a whole number of at least 0");
    long long daysBefore = static_cast<long long>(daysD);
    Booking& b = booking(id);
    if (b.status == "cancelled") return "refused: " + id + " is already cancelled";
    if (b.status == "waitlisted") {
      b.status = "cancelled";
      auto& wl = b.flight->waitlist;
      wl.erase(std::find(wl.begin(), wl.end(), &b));
      return id + " removed from the waitlist";
    }
    long long pct = refunds->percent(daysBefore);
    long long refund = b.paid * pct / 100;
    if (b.seat != nullptr) b.seat->holder = nullptr;
    b.seat = nullptr;
    b.status = "cancelled";
    std::vector<string> parts{id + " cancelled; refund " + to_string(refund) + " (" + to_string(pct) + "%)"};
    for (const auto& n : promote(*b.flight, b.cabin)) parts.push_back(n);
    return join(parts, " | ");
  }

  string manifest(const string& flightId) {
    Flight& f = flight(flightId);
    std::vector<string> taken;
    for (const auto& s : f.seats)
      if (s->holder != nullptr) taken.push_back(s->code + " " + s->holder->passenger + " " + s->holder->id);
    string list = join(taken, ", ");
    string queue;
    if (!f.waitlist.empty()) {
      std::vector<string> q;
      for (Booking* b : f.waitlist) q.push_back(b->passenger + " " + b->id);
      queue = "; waitlist " + join(q, ", ");
    }
    return f.id + ": " + (list.empty() ? string("empty") : list) + "; " + to_string(taken.size()) + " of " + to_string(f.seats.size()) + " seats taken" + queue;
  }

 private:
  std::unique_ptr<SeatAssignment> assignment;
  std::unique_ptr<RefundPolicy> refunds;
  std::vector<std::unique_ptr<Flight>> flights;
  std::vector<std::unique_ptr<Booking>> bookings;

  /** A seat freed in a cabin goes to the first passenger waiting for that cabin. */
  // The cabin's waitlist in promotion order: gold members first, then by time of joining.
  std::vector<Booking*> queue(const Flight& f, const string& cabin) const {
    std::vector<Booking*> gold, rest;
    for (Booking* b : f.waitlist)
      if (b->gold) gold.push_back(b);
    for (Booking* b : f.waitlist)
      if (b->cabin == cabin && !b->gold) rest.push_back(b);
    gold.insert(gold.end(), rest.begin(), rest.end());
    return gold;
  }

  std::vector<string> promote(Flight& f, const string& cabin) {
    std::vector<Booking*> q = queue(f, cabin);
    if (q.empty()) return {};
    Booking* next = q[0];
    auto it = std::find(f.waitlist.begin(), f.waitlist.end(), next);
    Seat* seat = assignment->pick(f, cabin);
    if (seat == nullptr) return {};
    f.waitlist.erase(it);
    next->confirm(seat);
    return {next->id + ": " + next->passenger + " confirmed in seat " + seat->code};
  }
  Flight& flight(const string& id) {
    for (auto& f : flights)
      if (f->id == id) return *f;
    odyssey::refuse("Unknown flight " + id);
  }
  Booking& booking(const string& id) {
    for (auto& b : bookings)
      if (b->id == id) return *b;
    odyssey::refuse("Unknown booking " + id);
  }
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  ReservationSystem system(std::make_unique<WindowFirst>(), std::make_unique<TieredRefund>());
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "flight") {
      double fare = o.dbl("fare");
      if (!isInteger(fare) || fare < 1) odyssey::refuse("Fare must be a positive whole number");
      out.push_back(system.addFlight(std::make_unique<Flight>(o.str("id"), o.str("route"), o.dbl("rows"), o.dbl("business"), o.dbl("width"), static_cast<long long>(fare))));
    } else if (o.op == "book") {
      optional<string> seat = o.has("seat") ? optional<string>(o.str("seat")) : std::nullopt;
      optional<string> cabin = o.has("cabin") ? optional<string>(o.str("cabin")) : std::nullopt;
      out.push_back(system.book(o.str("passenger"), o.str("flight"), seat, cabin, o.has("tier") ? optional<string>(o.str("tier")) : std::nullopt));
    } else if (o.op == "change") out.push_back(system.change(o.str("booking"), o.str("seat")));
    else if (o.op == "cancel") out.push_back(system.cancel(o.str("booking"), o.dbl("daysBefore")));
    else if (o.op == "manifest") out.push_back(system.manifest(o.str("flight")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
