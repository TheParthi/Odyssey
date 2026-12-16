# Planted bug: the chosen server's current weight is reset to 0 instead of having the total subtracted.
"""sd-021 Smooth weighted round robin (nginx): add weights, pick the highest current, subtract the total."""


def solve(input):
    servers = input["servers"]
    for s in servers:
        w = s["weight"]
        if isinstance(w, bool) or w != int(w) or w < 0:
            raise ValueError(f"{s['name']}: weight must be a whole number ≥ 0")
    total = sum(s["weight"] for s in servers)
    if total == 0:
        raise ValueError("At least one server needs a positive weight")
    current = [0] * len(servers)
    counts = {s["name"]: 0 for s in servers}
    sequence = []
    k = 0
    while k < input["picks"]:
        for i, s in enumerate(servers):
            current[i] += s["weight"]
        best = 0
        for i, c in enumerate(current):
            if c > current[best]:
                best = i
        current[best] = 0
        name = servers[best]["name"]
        sequence.append(name)
        counts[name] += 1
        k += 1
    return {"sequence": sequence, "counts": counts}
