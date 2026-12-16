# Planted bug: alpha weights the old estimate instead of the new sample.
"""sd-018 Smoothed latency: EWMA per backend; a pick takes the lowest estimate (first wins ties)."""


def solve(input):
    alpha, backends = input["alpha"], input["backends"]
    if not (0 < alpha <= 1):
        raise ValueError("alpha must be in (0, 1]")
    if not backends:
        raise ValueError("Give at least one backend")
    estimate = {b: input["initialMs"] for b in backends}
    picks = []
    for op in input["ops"]:
        if op["op"] == "observe":
            backend = op["backend"]
            if backend not in estimate:
                raise ValueError(f"Unknown backend {backend}")
            if not op["ms"] >= 0:
                raise ValueError("Latency must not be negative")
            estimate[backend] = (1 - alpha) * op["ms"] + alpha * estimate[backend]
        else:
            best = backends[0]
            for b in backends:
                if estimate[b] < estimate[best]:
                    best = b
            picks.append(best)
    return {"picks": picks, "finalEstimates": estimate}
