from typing import List


def solve(flowers: List[int]) -> int:
    first = {}
    pos = 0
    best = None
    for v in flowers:
        if v in first:
            cand = 2 * v + pos - first[v]
            best = cand if best is None else max(best, cand)
        else:
            first[v] = pos + max(v, 0)
        pos += max(v, 0)
    return best
