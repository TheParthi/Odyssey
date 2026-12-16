# Planted bug: only the arriving change is checked: buffered successors are not drained once the gap fills.
"""sd-037 Ordered CDC: buffer changes until the next LSN arrives, apply in LSN order, ignore duplicates."""


def solve(input):
    table = {}
    buffer = {}
    applied = []
    nxt = input["startLsn"]
    for c in input["arrivals"]:
        lsn = c["lsn"]
        if isinstance(lsn, bool) or lsn != int(lsn):
            raise ValueError("lsn must be a whole number")
        if lsn < nxt or lsn in buffer:
            continue
        buffer[lsn] = c
        ready = buffer.get(nxt)
        if ready is not None:
            if ready["op"] == "upsert":
                table[ready["key"]] = ready["value"]
            else:
                table.pop(ready["key"], None)
            applied.append(ready["lsn"])
            del buffer[nxt]
            nxt += 1
            ready = buffer.get(nxt)
    return {"table": table, "appliedOrder": applied, "nextLsn": nxt, "buffered": sorted(buffer)}
