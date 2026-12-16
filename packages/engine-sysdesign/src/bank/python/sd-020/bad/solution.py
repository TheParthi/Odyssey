# Planted bug: a tie goes to the second sample instead of the lower-numbered server.
"""sd-020 Power of two choices: send each request to the less loaded of two sampled servers."""


def whole(x):
    return not isinstance(x, bool) and isinstance(x, (int, float)) and x == int(x)


def solve(input):
    servers = input["servers"]
    if not whole(servers) or servers < 1:
        raise ValueError("servers must be ≥ 1")
    servers = int(servers)
    loads = [0] * servers
    single = [0] * servers
    for a, b in input["picks"]:
        if not all(whole(x) and 0 <= x < servers for x in (a, b)):
            raise ValueError(f"Pick ({a}, {b}) is out of range")
        a, b = int(a), int(b)
        choice = b if loads[b] <= loads[a] else a
        loads[choice] += 1
        single[a] += 1
    return {"loads": loads, "maxLoad": max(loads), "singleChoiceLoads": single, "singleChoiceMax": max(single)}
