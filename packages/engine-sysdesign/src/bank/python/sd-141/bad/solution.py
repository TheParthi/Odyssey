# Planted bug: a counter reset is counted as a negative increase instead of a restart from zero.
"""sd-141 Counter rate with resets: a drop in a monotonic counter means it restarted from zero, so its new value counts in full."""
import math


def solve(input):
    samples = input["samples"]
    increase = 0
    resets = 0
    for (t0, v0), (t, v) in zip(samples, samples[1:]):
        if t <= t0:
            raise ValueError("Sample times must increase")
        if v < v0:
            resets += 1
        increase += v - v0
    span = samples[-1][0] - samples[0][0] if samples else 0
    rate = 0 if span == 0 else math.floor(increase / span * 1000 + 0.5) / 1000
    return {"increase": increase, "rate": rate, "resets": resets}
