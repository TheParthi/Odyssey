# Planted bug: a gap exactly equal to the limit starts a new session.
"""sd-122 Session windows: per user, sorted events split into sessions wherever the gap exceeds the limit."""


def _js(x):
    return str(int(x)) if float(x).is_integer() else repr(x)


def solve(input):
    gap = input["gap"]
    if not gap > 0:
        raise ValueError("gap must be positive")
    by_user = {}
    for e in input["events"]:
        by_user.setdefault(e["user"], []).append(e["t"])
    out = []
    for user in sorted(by_user):
        ts = sorted(by_user[user])
        start = prev = ts[0]
        n = 0
        for t in ts:
            if n > 0 and t - prev >= gap:
                out.append(f"{user}: {_js(start)}-{_js(prev)} ({n})")
                start, n = t, 0
            prev = t
            n += 1
        out.append(f"{user}: {_js(start)}-{_js(prev)} ({n})")
    return out
