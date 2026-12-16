"""sd-035 Retry outcomes: retry retryable failures up to maxAttempts; a fatal failure dead-letters at once."""


def outcome_of(mid, attempts, max_attempts):
    for i in range(max_attempts):
        if i >= len(attempts):
            raise ValueError(f"{mid}: the scenario gives no result for attempt {i + 1}")
        r = attempts[i]
        if r == "ok":
            return {"id": mid, "outcome": "succeeded" if i == 0 else "succeeded-after-retry", "attemptsUsed": i + 1}
        if r == "fatal":
            return {"id": mid, "outcome": "dead-lettered-fatal", "attemptsUsed": i + 1}
    return {"id": mid, "outcome": "dead-lettered-exhausted", "attemptsUsed": max_attempts}


def solve(input):
    m = input["maxAttempts"]
    if isinstance(m, bool) or m != int(m) or m < 1:
        raise ValueError("maxAttempts must be a whole number ≥ 1")
    return [outcome_of(msg["id"], msg["attempts"], int(m)) for msg in input["messages"]]
