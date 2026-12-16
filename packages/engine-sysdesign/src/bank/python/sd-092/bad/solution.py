# Planted bug: a prepare with the same number as the promise is promised again (>= instead of >).
"""sd-092 Paxos acceptor: promise only higher numbers, accept at or above the promise, and lose it all on a non-durable restart."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    promised = 0
    accepted = None
    results = []
    for m in input["msgs"]:
        if m["type"] == "restart":
            if not input["durable"]:
                promised, accepted = 0, None
                out = "restarted (state lost)"
            else:
                out = "restarted"
        else:
            if not _is_whole(m["n"]) or m["n"] < 1:
                raise ValueError("Proposal numbers must be positive integers")
            n = int(m["n"])
            if m["type"] == "prepare":
                if n >= promised:
                    promised = n
                    out = f"promise {n}, " + ("none" if accepted is None else f"prior {accepted[0]}:{accepted[1]}")
                else:
                    out = f"nack (promised {promised})"
            elif n >= promised:
                promised = n
                accepted = (n, m["v"])
                out = f"accepted {n}:{m['v']}"
            else:
                out = f"nack (promised {promised})"
        results.append(out)
    return results
