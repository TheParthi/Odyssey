// Planted bug: the finder does not restart the run at a taken seat, so a "group" can straddle an already-held seat.
// Movie Ticket Booking (lld-12): the reference design in C++.
// Seats are held for a few minutes, then confirmed into a booking or released by expiry.
#include <cmath>
#include <map>
#include <memory>
#include <string>
#include <vector>

#include "odyssey.hpp"

const long long HOLD_MINUTES = 10;

static std::string joinWith(const std::vector<std::string>& parts, const std::string& sep) {
  std::string out;
  for (size_t i = 0; i < parts.size(); i++) out += (i == 0 ? "" : sep) + parts[i];
  return out;
}

struct SeatHold {
  std::string id;
  std::string user;
  std::string showId;
  std::vector<std::string> seatIds;
  long long expiresAt;
  bool confirmed = false;
  bool live(long long at) const { return !confirmed && at < expiresAt; }
};

struct Seat {
  std::string id;
  std::string tier;
  std::string bookedBy;  // empty: not booked
  bool booked = false;
  SeatHold* hold = nullptr;
  bool isFree(long long at) const { return !booked && (hold == nullptr || !hold->live(at)); }
};

class Show {
 public:
  std::string id;
  std::vector<Seat> seats;  // in map order: A1, A2, ...

  Show(std::string id_, long long rows, long long cols, long long premiumRows) : id(std::move(id_)) {
    for (long long r = 0; r < rows; r++)
      for (long long c = 1; c <= cols; c++) {
        std::string seatId = std::string(1, static_cast<char>(65 + r)) + std::to_string(c);
        seats.push_back(Seat{seatId, r >= rows - premiumRows ? "premium" : "regular"});
      }
  }
  Seat& seat(const std::string& seatId) {
    for (Seat& s : seats)
      if (s.id == seatId) return s;
    odyssey::refuse("Unknown seat " + seatId + " in show " + id);
  }
};

class TierPricing {
 public:
  long long price(const Seat& seat) const { return seat.tier == "premium" ? 250 : 150; }
};

struct Booking {
  std::string id;
  std::string user;
  std::string showId;
  std::vector<std::string> seatIds;
  long long amount;
  bool cancelled = false;
};

// Finds N adjacent free seats in one row, scanning rows and seats in order.
class SeatFinder {
 public:
  std::vector<std::string> find(const Show& show, long long count, long long at) const {
    std::vector<std::string> run;
    char row = 0;
    for (const Seat& s : show.seats) {
      if (s.id[0] != row) {
        row = s.id[0];
        run.clear();
      }
      if (s.isFree(at)) run.push_back(s.id);
      if (static_cast<long long>(run.size()) == count) return run;
    }
    return {};
  }
};

class BookingService {
 public:
  explicit BookingService(TierPricing p) : pricing(p) {}

  void addShow(std::unique_ptr<Show> s) {
    std::string id = s->id;
    shows[id] = std::move(s);
  }

  std::string hold(const std::string& user, const std::string& showId, const std::vector<std::string>& seatIds, long long at) {
    if (seatIds.empty()) odyssey::refuse("Choose at least one seat");
    Show& sh = show(showId);
    std::vector<Seat*> seats;
    for (const std::string& id : seatIds) seats.push_back(&sh.seat(id));
    // All seats or none: check every seat before holding any.
    for (Seat* s : seats)
      if (!s->isFree(at)) return "refused: " + s->id + " not available";
    auto h = std::make_unique<SeatHold>(SeatHold{"H" + std::to_string(holdSeq++), user, showId, seatIds, at + HOLD_MINUTES});
    SeatHold* hold = h.get();
    for (Seat* s : seats) s->hold = hold;
    holds[hold->id] = std::move(h);
    long long total = 0;
    for (Seat* s : seats) total += pricing.price(*s);
    return hold->id + " held " + joinWith(seatIds, ",") + " for " + user + " until " + std::to_string(hold->expiresAt) + ", total " + std::to_string(total);
  }

  std::string confirm(const std::string& user, const std::string& holdId, long long at) {
    auto it = holds.find(holdId);
    if (it == holds.end()) odyssey::refuse("Unknown hold " + holdId);
    SeatHold& hold = *it->second;
    if (hold.user != user) odyssey::refuse("Hold " + holdId + " belongs to another user");
    if (!hold.live(at)) return "refused: hold " + holdId + " expired";
    Show& sh = show(hold.showId);
    std::vector<Seat*> seats;
    for (const std::string& id : hold.seatIds) seats.push_back(&sh.seat(id));
    hold.confirmed = true;
    for (Seat* s : seats) {
      s->booked = true;
      s->bookedBy = user;
    }
    long long amount = 0;
    for (Seat* s : seats) amount += pricing.price(*s);
    std::string id = "B" + std::to_string(bookingSeq++);
    bookings[id] = Booking{id, user, sh.id, hold.seatIds, amount};
    return id + " confirmed " + joinWith(hold.seatIds, ",") + " for " + user + ", paid " + std::to_string(amount);
  }

  std::string cancel(const std::string& bookingId) {
    auto it = bookings.find(bookingId);
    if (it == bookings.end()) odyssey::refuse("Unknown booking " + bookingId);
    Booking& b = it->second;
    if (b.cancelled) return "refused: " + bookingId + " already cancelled";
    Show& sh = show(b.showId);
    for (const std::string& id : b.seatIds) {
      Seat& s = sh.seat(id);
      s.booked = false;
      s.bookedBy.clear();
      s.hold = nullptr;
    }
    b.cancelled = true;
    return bookingId + " cancelled, refund " + std::to_string(b.amount);
  }

  std::string available(const std::string& showId, long long at) {
    Show& sh = show(showId);
    long long free = 0;
    for (const Seat& s : sh.seats)
      if (s.isFree(at)) free++;
    return "free " + std::to_string(free) + " of " + std::to_string(sh.seats.size());
  }

  std::string group(const std::string& user, const std::string& showId, double count, long long at) {
    if (count != std::floor(count) || count < 1) odyssey::refuse("Group size must be at least one");
    std::vector<std::string> seatIds = finder.find(show(showId), static_cast<long long>(count), at);
    if (seatIds.empty()) return "refused: no " + std::to_string(static_cast<long long>(count)) + " seats together";
    return hold(user, showId, seatIds, at);
  }

  Show& show(const std::string& id) {
    auto it = shows.find(id);
    if (it == shows.end()) odyssey::refuse("Unknown show " + id);
    return *it->second;
  }

 private:
  SeatFinder finder;
  TierPricing pricing;
  std::map<std::string, std::unique_ptr<Show>> shows;
  std::map<std::string, std::unique_ptr<SeatHold>> holds;
  std::map<std::string, Booking> bookings;
  long long holdSeq = 1;
  long long bookingSeq = 1;
};

std::vector<std::string> simulate(const std::vector<odyssey::Op>& script) {
  BookingService svc{TierPricing()};
  std::vector<std::string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "show") {
      svc.addShow(std::make_unique<Show>(o.str("id"), o.num("rows"), o.num("cols"), o.num("premiumRows")));
      out.push_back("show " + o.str("id"));
    } else if (o.op == "hold") out.push_back(svc.hold(o.str("user"), o.str("show"), o.strings("seats"), o.num("at")));
    else if (o.op == "group") out.push_back(svc.group(o.str("user"), o.str("show"), o.dbl("count"), o.num("at")));
    else if (o.op == "confirm") out.push_back(svc.confirm(o.str("user"), o.str("hold"), o.num("at")));
    else if (o.op == "cancel") out.push_back(svc.cancel(o.str("booking")));
    else if (o.op == "available") out.push_back(svc.available(o.str("show"), o.num("at")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
