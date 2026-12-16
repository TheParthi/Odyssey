# Planted bug: the rated strategy forgets the 3 km radius, so a far-away highly rated driver is sent.
# Ride Booking (lld-23): the reference design in Python.
# Matching and pricing are strategies; a trip moves accepted -> started -> completed, or cancelled.
import math
from abc import ABC, abstractmethod
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal


def num(x):
    if isinstance(x, float) and x.is_integer():
        return str(int(x))
    return str(x)


def is_int(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and float(x).is_integer()


def js_round(x):
    """JavaScript Math.round: halves go up."""
    return math.floor(x + 0.5)


def to_fixed(x, digits):
    """JavaScript toFixed: exact value, ties away from zero."""
    return str(Decimal(x).quantize(Decimal(1).scaleb(-digits), rounding=ROUND_HALF_UP))


def locale_key(s):
    return (s.casefold(), s.swapcase())


class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def distance(self, o):
        """City blocks: Manhattan distance in km."""
        return abs(self.x - o.x) + abs(self.y - o.y)

    def __str__(self):
        return f"({num(self.x)},{num(self.y)})"


class Driver:
    def __init__(self, id_, at, vehicle):
        self.id = id_
        self.at = at
        self.vehicle = vehicle
        self.available = True
        self.ratings = []

    def rate(self, stars):
        self.ratings.append(stars)
        avg = sum(self.ratings) / len(self.ratings)
        return f"{self.id} rated {num(stars)} (average {to_fixed(avg, 1)} from {len(self.ratings)})"


class Trip:
    def __init__(self, id_, rider, pickup, drop, vehicle, fare, driver):
        self.id = id_
        self.rider = rider
        self.pickup = pickup
        self.drop = drop
        self.vehicle = vehicle
        self.fare = fare
        self.driver = driver
        self.state = "accepted"
        self.rated = False
        self.declined = set()

    def decline(self, driver_id):
        self.declined.add(driver_id)


class MatchingStrategy(ABC):
    @abstractmethod
    def match(self, pickup, vehicle, drivers, exclude): ...


class NearestDriver(MatchingStrategy):
    def match(self, pickup, vehicle, drivers, exclude):
        candidates = [d for d in drivers if d.available and d.vehicle == vehicle and d.id not in exclude]
        candidates.sort(key=lambda d: (d.at.distance(pickup), locale_key(d.id)))
        return candidates[0] if candidates else None


class RatedWithinRadius(MatchingStrategy):
    """Highest average rating among free drivers within 3 km (unrated counts as 0); ties nearest, then id."""

    def match(self, pickup, vehicle, drivers, exclude):
        def avg(d):
            return 0 if not d.ratings else sum(d.ratings) / len(d.ratings)

        candidates = [d for d in drivers if d.available and d.vehicle == vehicle and d.id not in exclude]
        candidates.sort(key=lambda d: (-avg(d), d.at.distance(pickup), locale_key(d.id)))
        return candidates[0] if candidates else None


class PricingStrategy(ABC):
    @abstractmethod
    def quote(self, vehicle, km, surge_percent): ...


@dataclass
class Rate:
    base: int
    per_km: int


class DistanceFare(PricingStrategy):
    def __init__(self):
        self.rates = {"bike": Rate(20, 8), "car": Rate(50, 15)}

    def quote(self, vehicle, km, surge_percent):
        r = self.rates.get(vehicle)
        if r is None:
            raise ValueError(f"Unknown vehicle {vehicle}")
        return js_round(((r.base + r.per_km * km) * surge_percent) / 100)


class RideService:
    def __init__(self, matcher, pricing):
        self.matcher: MatchingStrategy = matcher
        self.pricing = pricing
        self.drivers = []
        self.trips = []
        self.surge_percent = 100
        self.cancellation_fee = 20

    def add_driver(self, id_, at, vehicle):
        if any(d.id == id_ for d in self.drivers):
            raise ValueError(f"Duplicate driver {id_}")
        self.pricing.quote(vehicle, 0, 100)
        self.drivers.append(Driver(id_, at, vehicle))
        return f"{id_}: {vehicle} at {at}"

    def request(self, rider, pickup, drop, vehicle):
        km = pickup.distance(drop)
        fare = self.pricing.quote(vehicle, km, self.surge_percent)
        driver = self.matcher.match(pickup, vehicle, self.drivers, set())
        if driver is None:
            return f"refused: no available {vehicle}"
        driver.available = False
        trip = Trip(f"T{len(self.trips) + 1}", rider, pickup, drop, vehicle, fare, driver)
        self.trips.append(trip)
        return (f"{trip.id}: {rider} → {driver.id} ({num(driver.at.distance(pickup))} km away), "
                f"{num(km)} km trip, fare {num(fare)}")

    def start(self, id_):
        trip = self.trip(id_)
        if trip.state != "accepted":
            return f"refused: {id_} is {trip.state}"
        trip.state = "started"
        trip.driver.at = trip.pickup
        return f"{id_} started"

    def complete(self, id_):
        trip = self.trip(id_)
        if trip.state == "accepted":
            return f"refused: {id_} has not started"
        if trip.state != "started":
            return f"refused: {id_} is {trip.state}"
        trip.state = "completed"
        trip.driver.at = trip.drop
        trip.driver.available = True
        return f"{id_} completed; {trip.rider} pays {num(trip.fare)}; {trip.driver.id} now at {trip.drop}"

    def cancel(self, id_, by):
        trip = self.trip(id_)
        if by != trip.rider and by != trip.driver.id:
            raise ValueError(f"{by} is not on {id_}")
        if trip.state == "started":
            return f"refused: {id_} already started"
        if trip.state != "accepted":
            return f"refused: {id_} is {trip.state}"
        trip.driver.available = True
        if by == trip.rider:
            trip.state = "cancelled"
            return f"{id_} cancelled by {by}; fee {self.cancellation_fee}"
        # A driver cancelling is not the rider's fault: find someone else, never the same driver again.
        trip.decline(by)
        nxt = self.matcher.match(trip.pickup, trip.vehicle, self.drivers, trip.declined)
        if nxt is None:
            trip.state = "cancelled"
            return f"{id_}: {by} cancelled; no other {trip.vehicle}, trip cancelled"
        nxt.available = False
        trip.driver = nxt
        return f"{id_}: {by} cancelled; reassigned to {nxt.id} ({num(nxt.at.distance(trip.pickup))} km away)"

    def rate(self, id_, stars):
        if not is_int(stars) or stars < 1 or stars > 5:
            raise ValueError("Stars must be 1 to 5")
        trip = self.trip(id_)
        if trip.state != "completed":
            return f"refused: {id_} is not completed"
        if trip.rated:
            return f"refused: {id_} was already rated"
        trip.rated = True
        return trip.driver.rate(stars)

    def trip(self, id_):
        trip = next((x for x in self.trips if x.id == id_), None)
        if trip is None:
            raise ValueError(f"Unknown trip {id_}")
        return trip


def simulate(script):
    service = RideService(NearestDriver(), DistanceFare())
    out = []
    for o in script:
        op = o.get("op")
        if op == "matching":
            rule = o.get("rule")
            if rule != "nearest" and rule != "rated":
                raise ValueError(f"Unknown matching rule {rule}")
            service.matcher = RatedWithinRadius() if rule == "rated" else NearestDriver()
            out.append(f"matching: {'highest rated within 3 km' if rule == 'rated' else 'nearest'}")
        elif op == "driver":
            out.append(service.add_driver(o.get("id"), Point(o.get("x"), o.get("y")), o.get("vehicle")))
        elif op == "surge":
            p = o.get("percent")
            if not is_int(p) or p < 100 or p > 300:
                raise ValueError("Surge must be 100 to 300 percent")
            service.surge_percent = p
            out.append(f"surge {num(p)}%")
        elif op == "request":
            out.append(service.request(o.get("rider"), Point(o.get("x"), o.get("y")),
                                       Point(o.get("toX"), o.get("toY")), o.get("vehicle")))
        elif op == "start":
            out.append(service.start(o.get("trip")))
        elif op == "complete":
            out.append(service.complete(o.get("trip")))
        elif op == "cancel":
            out.append(service.cancel(o.get("trip"), o.get("by")))
        elif op == "rate":
            out.append(service.rate(o.get("trip"), o.get("stars")))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
