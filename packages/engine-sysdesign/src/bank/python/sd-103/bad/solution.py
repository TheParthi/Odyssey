# Planted bug: cancelling a reservation does not return its stock.
"""sd-103 Idempotent reservation: each saga reserves once; cancel returns stock; confirm locks it; repeats are harmless."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    stock = input["stock"]
    if not _is_whole(stock) or stock < 0:
        raise ValueError("Stock must be a non-negative integer")
    available = int(stock)
    sagas = {}
    log = []
    for c in input["commands"]:
        s = sagas.get(c["saga"])
        if c["cmd"] == "reserve":
            qty = c["qty"]
            if not _is_whole(qty) or qty < 1:
                raise ValueError("Quantity must be a positive integer")
            qty = int(qty)
            if s is None:
                if qty <= available:
                    available -= qty
                    sagas[c["saga"]] = {"state": "reserved", "qty": qty}
                    out = "reserved"
                else:
                    sagas[c["saga"]] = {"state": "rejected", "qty": 0}
                    out = f"rejected: insufficient ({available} < {qty})"
            else:
                out = "ignored: cancelled" if s["state"] == "cancelled" else f"already {s['state']}"
        elif c["cmd"] == "cancel":
            if s is None:
                sagas[c["saga"]] = {"state": "cancelled", "qty": 0}
                out = "cancelled (nothing reserved)"
            elif s["state"] == "reserved":
                s["state"] = "cancelled"
                out = "cancelled"
            elif s["state"] == "confirmed":
                out = "refused: confirmed"
            else:
                out = f"already {s['state']}"
        elif s is not None and s["state"] == "reserved":
            s["state"] = "confirmed"
            out = "confirmed"
        elif s is not None and s["state"] == "confirmed":
            out = "already confirmed"
        else:
            out = f"refused: {s['state'] if s is not None else 'unknown'}"
        log.append(out)
    return {"log": log, "available": available}
