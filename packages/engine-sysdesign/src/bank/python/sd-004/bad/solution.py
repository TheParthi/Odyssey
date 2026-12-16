# Planted bug: the ceiling divides by the parallel share instead of the serial share.
"""sd-004 Amdahl's Law: speedup = 1 / (serial + parallel / n), capped at 1 / serial."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def _js(n):
    # Numbers in messages read like JavaScript's String(n): 2.0 is "2".
    return str(int(n)) if isinstance(n, float) and n.is_integer() else str(n)


def solve(input):
    p = input["parallelFraction"]
    if not 0 <= p <= 1:
        raise ValueError("parallelFraction must be between 0 and 1")
    workers = input["workers"]
    if not workers:
        raise ValueError("Give at least one worker count")
    serial = 1 - p
    speedups = []
    for n in workers:
        if not _is_whole(n) or n < 1:
            raise ValueError(f"Worker count {_js(n)} must be a whole number of at least 1")
        speedup = 1 / (serial + p / n)
        speedups.append({"workers": int(n), "speedup": speedup, "efficiency": speedup / n})
    return {"speedups": speedups, "ceiling": None if serial == 0 else 1 / p}
