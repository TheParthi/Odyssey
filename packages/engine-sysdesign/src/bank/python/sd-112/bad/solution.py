# Planted bug: a call that answers after the deadline is still used live.
"""sd-112 Partial BFF response: optional parts fall back or go missing; a failed required part makes the whole response 503."""


def solve(input):
    deadline = input["deadline"]
    if not deadline > 0:
        raise ValueError("deadline must be positive")
    status = 200
    parts = []
    for c in input["calls"]:
        if not c["latency"] >= 0:
            raise ValueError(f"{c['name']}: latency must be ≥ 0")
        live = c["ok"]
        source = "live" if live else "fallback" if c["hasFallback"] else "missing"
        if not live and c["required"]:
            status = 503
        parts.append({"name": c["name"], "source": source})
    latency = min(deadline, max([0, *(c["latency"] for c in input["calls"])]))
    degraded = [p["name"] for p in parts if p["source"] != "live"]
    return {"status": status, "parts": parts, "degraded": degraded, "latency": latency}
