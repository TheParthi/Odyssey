# Planted bug: instances that are still starting are left out of the surge total.
"""sd-132 Rolling deployment audit: after every event, available ≥ replicas − maxUnavailable and total ≤ replicas + maxSurge."""


def solve(input):
    replicas = input["replicas"]
    min_available = replicas - input["maxUnavailable"]
    max_total = replicas + input["maxSurge"]
    old, starting, ready = replicas, 0, 0
    violations = []
    for i, ev in enumerate(input["trace"], start=1):
        if ev == "start":
            starting += 1
        elif ev in ("ready", "crash"):
            if starting == 0:
                raise ValueError(f"Event {i} {ev}: no new instance is starting")
            starting -= 1
            if ev == "ready":
                ready += 1
        else:
            if old == 0:
                raise ValueError(f"Event {i} stop: no old instance left")
            old -= 1
        available = old + ready
        total = old + ready
        if available < min_available:
            violations.append(f"event {i} {ev}: available {available} < {min_available}")
        if total > max_total:
            violations.append(f"event {i} {ev}: total {total} > {max_total}")
    return {"violations": violations, "complete": old == 0 and ready == replicas and starting == 0}
