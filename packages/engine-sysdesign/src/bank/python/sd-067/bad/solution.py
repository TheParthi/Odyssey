# Planted bug: a waiter whose deadline is exactly now is timed out (<= instead of <), so a zero-timeout request never gets a free connection.
"""sd-067 Pool waiters: an event simulation; free connections go to waiters by priority, then arrival, then id."""
import math


def fmt(x):
    """A number as JS String() prints it (whole numbers without a decimal point)."""
    return str(int(x)) if x == int(x) else repr(x)


def solve(input):
    size, requests = input["size"], input["requests"]
    if isinstance(size, bool) or size != int(size) or size < 1:
        raise ValueError("Pool size must be a positive integer")
    if len({q["id"] for q in requests}) != len(requests):
        raise ValueError("Request ids must be unique")
    result = {}
    pending = sorted(requests, key=lambda q: q["at"])
    releases = []
    free = size
    waiting = []
    while pending or releases:
        t = min([pending[0]["at"] if pending else math.inf] + releases)
        for i in range(len(releases) - 1, -1, -1):
            if releases[i] == t:
                releases.pop(i)
                free += 1
        while pending and pending[0]["at"] == t:
            waiting.append(pending.pop(0))
        for w in waiting:
            if w["at"] + w["timeout"] <= t:
                result[w["id"]] = f"timeout@{fmt(w['at'] + w['timeout'])}"
        waiting = sorted((w for w in waiting if w["at"] + w["timeout"] > t), key=lambda w: (-w["priority"], w["at"], w["id"]))
        while free > 0 and waiting:
            w = waiting.pop(0)
            free -= 1
            releases.append(t + w["hold"])
            result[w["id"]] = f"granted@{fmt(t)}"
    for w in waiting:
        result[w["id"]] = f"timeout@{fmt(w['at'] + w['timeout'])}"
    return [result.get(q["id"], "unknown") for q in requests]
