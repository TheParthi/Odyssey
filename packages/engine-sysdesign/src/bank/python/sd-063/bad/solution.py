# Planted bug: the hottest shard is the one with the most keys, not the most requests.
"""sd-063 Hash shard load: hash mod n per key; balanced key counts can still hide a hot shard."""


def solve(input):
    n = input["shards"]
    if isinstance(n, bool) or n != int(n) or n < 1:
        raise ValueError("shards must be a whole number ≥ 1")
    n = int(n)
    keys, reqs = [0] * n, [0] * n
    total = 0
    hot = None
    for k in input["keys"]:
        h = k["hash"]
        if isinstance(h, bool) or h != int(h) or h < 0 or h > 0xFFFFFFFF:
            raise ValueError(f"{k['key']}: hash must be an unsigned 32-bit integer")
        if not k["requests"] >= 0:
            raise ValueError(f"{k['key']}: requests must not be negative")
        shard = int(h) % n
        keys[shard] += 1
        reqs[shard] += k["requests"]
        total += k["requests"]
        if hot is None or k["requests"] > hot[1]:
            hot = (k["key"], k["requests"])
    hottest = 0
    for i, r in enumerate(reqs):
        if keys[i] > keys[hottest]:
            hottest = i
    mean = total / n
    return {
        "keysPerShard": keys,
        "requestsPerShard": reqs,
        "hottestShard": hottest,
        "imbalance": 1 if mean == 0 else reqs[hottest] / mean,
        "hottestKey": None if hot is None or total == 0 else {"key": hot[0], "share": hot[1] / total},
    }
