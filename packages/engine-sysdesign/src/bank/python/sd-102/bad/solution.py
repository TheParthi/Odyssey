# Planted bug: a delivery that is already buffered is buffered again instead of reported as a duplicate.
"""sd-102 Ordered idempotent consumer: apply each aggregate's events in sequence, buffer gaps, drop duplicates."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    last = {}
    buffered = {}
    log = []
    for d in input["deliveries"]:
        agg, seq = d["agg"], d["seq"]
        if not _is_whole(seq) or seq < 1:
            raise ValueError("Sequence numbers start at 1")
        seq = int(seq)
        done = last.get(agg, 0)
        buf = buffered.setdefault(agg, set())
        if seq <= done:
            out = f"duplicate {agg}#{seq}"
        elif seq > done + 1:
            buf.add(seq)
            out = f"buffer {agg}#{seq}"
        else:
            applied = [seq]
            nxt = seq + 1
            while nxt in buf:
                buf.remove(nxt)
                applied.append(nxt)
                nxt += 1
            last[agg] = nxt - 1
            out = "apply " + ",".join(f"{agg}#{n}" for n in applied)
        log.append(out)
    waiting = sorted(f"{a}#{n}" for a, s in buffered.items() for n in s)
    return {"log": log, "last": last, "waiting": waiting}
