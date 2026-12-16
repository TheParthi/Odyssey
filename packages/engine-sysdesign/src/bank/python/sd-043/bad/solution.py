# Planted bug: the backoff is not capped, so it keeps doubling past cap.
"""sd-043 Webhook retries: capped exponential backoff with equal jitter, then dead-letter."""
import math


def solve(input):
    base, cap, max_attempts = input["base"], input["cap"], input["maxAttempts"]
    if not base > 0 or not cap >= base or isinstance(max_attempts, bool) or max_attempts != int(max_attempts) or max_attempts < 1:
        raise ValueError("Need base > 0, cap ≥ base and maxAttempts ≥ 1")
    outcomes, jitter = input["outcomes"], input["jitter"]
    attempts = []
    at = input["start"]
    for n in range(1, int(max_attempts) + 1):
        if n - 1 >= len(outcomes):
            raise ValueError(f"No outcome given for attempt {n}")
        ok = outcomes[n - 1]
        attempts.append({"n": n, "at": at, "ok": ok})
        if ok:
            return {"attempts": attempts, "outcome": "delivered"}
        if n == max_attempts:
            break
        j = jitter[n - 1] if n - 1 < len(jitter) else None
        if j is None or not 0 <= j <= 1:
            raise ValueError(f"jitter for retry {n} must be in [0, 1]")
        d = base * 2 ** (n - 1)
        at += math.floor(d / 2 + j * (d / 2))
    return {"attempts": attempts, "outcome": "dead-lettered"}
