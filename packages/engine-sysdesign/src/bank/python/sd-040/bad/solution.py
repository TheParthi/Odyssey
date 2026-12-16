# Planted bug: a message is delivered once more than maxReceives before dead-lettering (> instead of >=).
"""sd-040 Visibility timeout: a received message hides for a lease; expired leases redeliver; too many receives dead-letter."""
import math


def solve(input):
    timeout, max_receives = input["visibilityTimeout"], input["maxReceives"]
    if not timeout > 0 or isinstance(max_receives, bool) or max_receives != int(max_receives) or max_receives < 1:
        raise ValueError("visibilityTimeout must be positive and maxReceives a whole number ≥ 1")
    msgs = [{"id": i, "invisibleUntil": -math.inf, "receives": 0, "holder": None} for i in input["messages"]]
    dead, results = [], []
    last = -math.inf

    def visible(t):
        return next((m for m in msgs if t >= m["invisibleUntil"]), None)

    for o in input["ops"]:
        t = o["t"]
        if t < last:
            raise ValueError("Operations must be in time order")
        last = t
        if o["op"] == "delete":
            m = next((x for x in msgs if x["id"] == o["id"]), None)
            ok = m is not None and m["holder"] == o["consumer"] and t < m["invisibleUntil"]
            if ok:
                msgs.remove(m)
            results.append({"op": "delete", "ok": ok})
            continue
        m = visible(t)
        while m is not None and m["receives"] > max_receives:
            dead.append(m["id"])
            msgs.remove(m)
            m = visible(t)
        if m is None:
            results.append({"op": "receive", "id": None, "receiveCount": 0})
            continue
        m["receives"] += 1
        m["holder"] = o["consumer"]
        m["invisibleUntil"] = t + timeout
        results.append({"op": "receive", "id": m["id"], "receiveCount": m["receives"]})
    return {"results": results, "deadLettered": dead}
