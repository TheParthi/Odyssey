# Planted bug: the drain is applied before new lines are accepted, so the buffer frees room too early.
"""sd-138 Log shipper back-pressure: a bounded buffer drained per tick; drop-new loses overflow, block keeps it as an application backlog."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    capacity, drain, policy = input["capacity"], input["drain"], input["policy"]
    if not _is_whole(capacity) or capacity < 1 or not _is_whole(drain) or drain < 0:
        raise ValueError("capacity ≥ 1 and drain ≥ 0 are required")
    if policy not in ("drop-new", "block"):
        raise ValueError("Unknown policy")
    capacity, drain = int(capacity), int(drain)
    buffer = backlog = dropped = max_buffer = 0
    per_tick = []
    for p in input["produced"]:
        if not _is_whole(p) or p < 0:
            raise ValueError("Produced counts must be whole numbers ≥ 0")
        offered = int(p) + backlog
        buffer -= min(buffer, drain)
        accepted = min(offered, capacity - buffer)
        if policy == "drop-new":
            dropped += offered - accepted
            backlog = 0
        else:
            backlog = offered - accepted
        buffer += accepted
        max_buffer = max(max_buffer, buffer)
        per_tick.append(buffer)
    return {"perTick": per_tick, "maxBuffer": max_buffer, "dropped": dropped, "backlog": backlog}
