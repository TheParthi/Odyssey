from typing import List


def solve(queries: List[List[int]]) -> List[int]:
    mx = max((r for _, r in queries), default=0)
    composite = [False] * (mx + 1)
    prefix = [0] * (mx + 1)
    for p in range(2, mx + 1):
        if not composite[p]:
            for m in range(p * p, mx + 1, p):
                composite[m] = True
        prefix[p] = prefix[p - 1] + (0 if composite[p] else 1)
    return [prefix[r] - prefix[l - 1] for l, r in queries]
