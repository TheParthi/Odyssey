# Planted bug: wasted work counts the whole late hop, not just the part after the deadline.
"""sd-027 gRPC deadlines: with propagation a hop that receives an expired call refuses; without, late work is wasted."""


def solve(input):
    deadline = input["budgetMs"]
    if not deadline > 0:
        raise ValueError("budgetMs must be positive")
    now = 0
    wasted = 0
    for h in input["hops"]:
        if not h["networkMs"] >= 0 or not h["workMs"] >= 0:
            raise ValueError(f"{h['service']}: times must not be negative")
        now += h["networkMs"]
        if input["propagate"] and now >= deadline:
            return {"status": "DEADLINE_EXCEEDED", "stoppedAt": h["service"], "wastedWorkMs": wasted}
        start = now
        now += h["workMs"]
        wasted += max(0, now - start if now > deadline else 0)
    return {"status": "OK" if now <= deadline else "DEADLINE_EXCEEDED", "stoppedAt": None, "wastedWorkMs": wasted}
