# Planted bug: when the message's l wins, the counter restarts at 0 instead of c_m + 1.
"""sd-089 Hybrid logical clock: l tracks the largest physical time seen, c breaks ties; drifting messages are rejected."""


def _js(x):
    return str(int(x)) if float(x).is_integer() else repr(x)


def solve(input):
    if not input["maxDrift"] >= 0:
        raise ValueError("maxDrift must be non-negative")
    l, c = input["l"], input["c"]
    out = []
    for e in input["events"]:
        pt = e["pt"]
        if e["type"] == "local":
            nxt = max(l, pt)
            c = c + 1 if nxt == l else 0
            l = nxt
        else:
            if e["l"] - pt > input["maxDrift"]:
                out.append(f"rejected (drift {_js(e['l'] - pt)})")
                continue
            nxt = max(l, e["l"], pt)
            if nxt == l and nxt == e["l"]:
                c = max(c, e["c"]) + 1
            elif nxt == l:
                c = c + 1
            elif nxt == e["l"]:
                c = 0
            else:
                c = 0
            l = nxt
        out.append(f"{_js(l)}.{_js(c)}")
    return out
