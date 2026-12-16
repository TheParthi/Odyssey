# Planted bug: a score tie keeps the earlier shard instead of the smaller id.
"""sd-061 Cross-shard top-k: k-way merge of per-shard sorted lists (higher score first, ties by id)."""


def solve(input):
    k, shards = input["k"], input["shards"]
    if isinstance(k, bool) or k != int(k) or k < 1:
        raise ValueError("k must be a whole number ≥ 1")
    seen = set()
    for s, lst in enumerate(shards):
        for i, r in enumerate(lst):
            if r["id"] in seen:
                raise ValueError(f"id {r['id']} appears on two shards")
            seen.add(r["id"])
            if i > 0 and r["score"] > lst[i - 1]["score"]:
                raise ValueError(f"shard {s} is not sorted by score")
    pos = [0] * len(shards)
    out = []
    while len(out) < k:
        best = -1
        for s in range(len(shards)):
            if pos[s] >= len(shards[s]):
                continue
            cand = shards[s][pos[s]]
            if best < 0:
                best = s
                continue
            cur = shards[best][pos[best]]
            if cand["score"] > cur["score"]:
                best = s
        if best < 0:
            break
        out.append({**shards[best][pos[best]], "shard": best})
        pos[best] += 1
    return out
