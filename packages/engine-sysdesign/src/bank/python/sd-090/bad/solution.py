# Planted bug: storage accepts any write, so a stale fencing token is never rejected.
"""sd-090 Lease lock with fencing tokens: leases expire, and storage rejects writes with a token older than the newest seen."""


def _js(x):
    return str(int(x)) if float(x).is_integer() else repr(x)


def solve(input):
    ttl = input["ttl"]
    if not ttl > 0:
        raise ValueError("Lease ttl must be positive")
    holder = None
    issued = 0
    storage_max = 0
    results = []
    for o in input["ops"]:
        t = o["t"]
        live = holder if holder is not None and t < holder["until"] else None
        if o["op"] == "acquire":
            if live is not None:
                out = "busy"
            else:
                issued += 1
                holder = {"client": o["client"], "token": issued, "until": t + ttl}
                out = f"granted {issued}"
        elif o["op"] == "renew":
            if live is None or live["client"] != o["client"] or live["token"] != o["token"]:
                out = "lost lease"
            else:
                live["until"] = t + ttl
                out = f"renewed until {_js(live['until'])}"
        elif o["op"] == "release":
            if live is not None and live["client"] == o["client"] and live["token"] == o["token"]:
                holder = None
                out = "released"
            else:
                out = "not holder"
        elif o["token"] < 0:
            out = f"rejected (stale token {_js(o['token'])} < {_js(storage_max)})"
        else:
            storage_max = o["token"]
            out = "accepted"
        results.append(out)
    return results
