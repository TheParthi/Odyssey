# Planted bug: the mean load ignores idle reducers, so skew and hot keys are judged against too high a mean.
"""sd-121 Reducer skew: hash-partition keys to reducers, measure max/mean load, and name the hot keys above the mean."""
import math


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def _fnv1a(s):
    # FNV-1a over UTF-16 code units, as JavaScript's charCodeAt sees the string.
    data = s.encode("utf-16-le")
    h = 0x811C9DC5
    for i in range(0, len(data), 2):
        h ^= data[i] | (data[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def solve(input):
    reducers, counts = input["reducers"], input["counts"]
    if not _is_whole(reducers) or reducers < 1:
        raise ValueError("Need at least one reducer")
    reducers = int(reducers)
    loads = [0] * reducers
    for key, n in counts.items():
        loads[_fnv1a(key) % reducers] += n
    total = sum(counts.values())
    mean = total / max(1, sum(1 for l in loads if l > 0))
    top = max(loads)
    hot = sorted(k for k, n in counts.items() if n > mean)
    skew = 1 if mean == 0 else math.floor(top / mean * 100 + 0.5) / 100
    return {"loads": loads, "maxReducer": loads.index(top), "skew": skew, "hotKeys": hot}
