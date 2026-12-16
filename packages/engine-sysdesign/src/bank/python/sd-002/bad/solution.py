# Planted bug: solving for time in system divides the arrival rate by the count (lambda / L instead of L / lambda).
"""sd-002 Little's Law: L = lambda x W; given two of the three, solve the third."""
import math


def _result(in_flight, arrivals, seconds, solved_for):
    return {"inFlight": in_flight, "arrivalsPerSecond": arrivals, "secondsInSystem": seconds, "solvedFor": solved_for}


def solve(input):
    l = input.get("inFlight")
    lam = input.get("arrivalsPerSecond")
    w = input.get("secondsInSystem")
    given = [v for v in (l, lam, w) if v is not None]
    if len(given) != 2:
        raise ValueError("Give exactly two of inFlight, arrivalsPerSecond and secondsInSystem")
    if any(not v >= 0 or not math.isfinite(v) for v in given):
        raise ValueError("Values must be finite and not negative")
    if l is None:
        return _result(lam * w, lam, w, "inFlight")
    if w is None:
        if lam == 0:
            raise ValueError("With no arrivals the time in system is undefined")
        return _result(l, lam, lam / l, "secondsInSystem")
    if w == 0:
        raise ValueError("With zero time in system the arrival rate is undefined")
    return _result(l, l / w, w, "arrivalsPerSecond")
