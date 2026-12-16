from typing import Any, List, Optional

def solve(n: int, ranges: List[List[int]]) -> List[List[int]]:
    covered = [False] * n
    for a, b in ranges:
        for p in range(a, b + 1):
            covered[p] = True
    out = []
    start = -1
    for p in range(n):
        if not covered[p] and start == -1:
            start = p
        if covered[p] and start != -1:
            out.append([start, p - 1])
            start = -1
    if start != -1:
        out.append([start, n - 1])
    return out
