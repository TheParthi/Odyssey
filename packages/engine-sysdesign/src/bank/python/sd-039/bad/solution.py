# Planted bug: equal priorities fall straight to FIFO order, skipping the earlier-due tie-break.
"""sd-039 Delayed priority queue: a poll takes the highest-priority available item, then earliest due, then FIFO."""


def solve(input):
    items = []
    ids = set()
    out = []
    seq = 0
    for o in input:
        if o["op"] == "enqueue":
            if o["id"] in ids:
                raise ValueError(f"Duplicate message id {o['id']}")
            if o["priority"] != int(o["priority"]):
                raise ValueError(f"{o['id']}: priority must be a whole number")
            ids.add(o["id"])
            items.append({"id": o["id"], "priority": o["priority"], "availableAt": o["availableAt"], "seq": seq})
            seq += 1
            continue
        ready = [it for it in items if it["availableAt"] <= o["at"]]
        best = min(ready, key=lambda it: (-it["priority"], it["seq"]), default=None)
        if best is not None:
            items.remove(best)
        out.append(None if best is None else best["id"])
    return out
