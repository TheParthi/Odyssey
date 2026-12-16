from typing import List


def solve(k: int, n: int) -> List[List[int]]:
    out = []
    for mask in range(512):
        pick = [d for d in range(1, 10) if mask & (1 << (d - 1))]
        if len(pick) != k:
            continue
        if sum(pick) == n:
            out.append(pick)
    out.sort(key=lambda p: ','.join(map(str, p)))
    return out
