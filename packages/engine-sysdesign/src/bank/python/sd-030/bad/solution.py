# Planted bug: refilled tokens are not capped at the bucket capacity.
"""sd-030 Token bucket: refill by elapsed time (capped at capacity), allow when enough tokens for the cost."""


def solve(input):
    capacity, rate = input["capacity"], input["refillPerSecond"]
    if not capacity > 0 or not rate >= 0:
        raise ValueError("capacity must be positive and refillPerSecond not negative")
    tokens = capacity
    last_at = None
    out = []
    for r in input["requests"]:
        at, cost = r["at"], r["cost"]
        if last_at is not None and at < last_at:
            raise ValueError("Requests must be in time order")
        if not cost > 0:
            raise ValueError("cost must be positive")
        if last_at is not None:
            tokens = tokens + (at - last_at) * rate
        last_at = at
        allowed = tokens >= cost
        if allowed:
            tokens -= cost
        out.append(allowed)
    return out
