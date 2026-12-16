# Planted bug: a resolved event is sent even when the alert was not firing.
"""sd-134 Alert de-duplication: notify on firing, repeat only after repeatInterval, notify resolved once; suppress the rest."""
import math


def solve(input):
    repeat_interval = input["repeatInterval"]
    if not repeat_interval > 0:
        raise ValueError("repeatInterval must be positive")
    states = {}
    notifications = []
    suppressed = 0
    last_t = -math.inf
    for e in input["events"]:
        t = e["t"]
        if t < last_t:
            raise ValueError("Events must be in time order")
        last_t = t
        s = states.setdefault(e["key"], {"firing": False, "last": -math.inf})
        kind = None
        if e["state"] == "firing":
            if not s["firing"]:
                kind = "firing"
            elif t - s["last"] >= repeat_interval:
                kind = "repeat"
            if kind is not None:
                s["firing"], s["last"] = True, t
        else:
            kind = "resolved"
            s["firing"] = False
        if kind is None:
            suppressed += 1
        else:
            notifications.append({"t": t, "key": e["key"], "kind": kind})
    return {"notifications": notifications, "suppressed": suppressed}
