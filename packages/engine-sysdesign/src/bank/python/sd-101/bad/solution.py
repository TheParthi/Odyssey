# Planted bug: the completed steps are undone in the order they ran, not in reverse.
"""sd-101 Saga with retries: each step gets maxAttempts tries; when one runs out, undo the completed steps in reverse."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    log = []
    done = []
    for s in input["steps"]:
        if not _is_whole(s["maxAttempts"]) or s["maxAttempts"] < 1:
            raise ValueError(f"{s['name']}: maxAttempts must be a positive integer")
        ok = False
        a = 1
        while a <= s["maxAttempts"] and not ok:
            ok = a - 1 >= len(s["results"]) or s["results"][a - 1] == "ok"
            log.append(f"{s['name']}#{a} {'ok' if ok else 'fail'}")
            a += 1
        if not ok:
            log.extend(f"undo {d}" for d in done)
            return {"log": log, "outcome": "compensated"}
        done.append(s["name"])
    return {"log": log, "outcome": "committed"}
