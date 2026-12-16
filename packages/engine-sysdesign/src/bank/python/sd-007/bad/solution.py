# Planted bug: reads are said to see the latest write when R + W equals N (>= instead of >).
"""sd-007 Quorums under a partition: which side can read or write, R + W > N, and split-brain writes."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    everyone = [m for group in input["groups"] for m in group]
    if len(set(everyone)) != len(everyone):
        raise ValueError("A replica appears in two groups")
    n = len(everyone)
    if n == 0:
        raise ValueError("No replicas")
    w, r = input["w"], input["r"]
    if not _is_whole(w) or not _is_whole(r) or not (1 <= w <= n and 1 <= r <= n):
        raise ValueError(f"W and R must be whole numbers from 1 to N ({n})")
    groups = [{"members": members, "canWrite": len(members) >= w, "canRead": len(members) >= r} for members in input["groups"]]
    writers = sum(1 for g in groups if g["canWrite"])
    return {"n": n, "groups": groups, "readsSeeLatestWrite": r + w >= n, "conflictingWritesPossible": writers >= 2}
