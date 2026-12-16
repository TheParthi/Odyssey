# Planted bug: the backoff delay is never capped at maxDelay.
"""sd-099 Outbox retries: capped exponential backoff, then the dead-letter queue after maxAttempts."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def _js(x):
    return str(int(x)) if float(x).is_integer() else repr(x)


def solve(input):
    max_attempts = input["maxAttempts"]
    if not _is_whole(max_attempts) or max_attempts < 1:
        raise ValueError("maxAttempts must be a positive integer")
    base, max_delay = input["base"], input["maxDelay"]
    if not base > 0 or max_delay < base:
        raise ValueError("Need 0 < base ≤ maxDelay")
    out = []
    for e in input["events"]:
        t = e["at"]
        attempt = 1
        while True:
            ok = attempt - 1 >= len(e["results"]) or e["results"][attempt - 1] == "ok"
            if ok:
                out.append(f"published@{_js(t)} after {attempt}")
                break
            if attempt == max_attempts:
                out.append(f"dead-letter@{_js(t)} after {attempt}")
                break
            t += base * 2 ** (attempt - 1)
            attempt += 1
    return out
