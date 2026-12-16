# Planted bug: linear counting is never used, so small cardinalities get the biased raw estimate.
"""sd-106 HyperLogLog merge: register-wise max, then the HLL estimate with linear counting for small ranges."""
import math


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def _alpha(m):
    return {16: 0.673, 32: 0.697, 64: 0.709}.get(m, 0.7213 / (1 + 1.079 / m))


def solve(input):
    a, b = input["a"], input["b"]
    m = len(a)
    if m != len(b):
        raise ValueError("Sketches must have the same number of registers")
    if m < 16 or (m & (m - 1)) != 0:
        raise ValueError("m must be a power of two ≥ 16")
    for r in [*a, *b]:
        if not _is_whole(r) or r < 0:
            raise ValueError("Registers are non-negative whole numbers")
    merged = [max(x, y) for x, y in zip(a, b)]
    total = sum(2.0 ** -r for r in merged)
    raw = (_alpha(m) * m * m) / total
    zeros = sum(1 for r in merged if r == 0)
    estimate = raw
    if raw <= 2.5 * m and zeros < 0:
        estimate = m * math.log(m / zeros)
    return {"merged": merged, "estimate": estimate}
