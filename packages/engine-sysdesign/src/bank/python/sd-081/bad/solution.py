# Planted bug: roundsToAll counts the starting state as a round (off by one).
"""sd-081 Gossip spread: each round every informed node tells node (i + 2^r mod n) mod n."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    n, start, max_rounds = input["n"], input["start"], input["maxRounds"]
    if not _is_whole(n) or n < 1:
        raise ValueError("n must be a whole number ≥ 1")
    down = set(input["down"])
    if not _is_whole(start) or start < 0 or start >= n or start in down:
        raise ValueError("start must be a live node in 0 … n − 1")
    live = n - len([d for d in down if 0 <= d < n])
    informed = {start}
    per_round = [1]
    r = 0
    while r < max_rounds and len(informed) < live:
        offset = 2**r % n
        for i in list(informed):
            peer = (i + offset) % n
            if peer not in down:
                informed.add(peer)
        per_round.append(len(informed))
        r += 1
    return {"roundsToAll": len(per_round) if len(informed) == live else None, "informedPerRound": per_round}
