from typing import List


def solve(qualifications: List[int], applications: List[List[int]]) -> int:
    n = len(qualifications)
    best = [-1] * n
    for boss, worker, cost in applications:
        if best[worker] == -1 or cost < best[worker]:
            best[worker] = cost
    top = max(qualifications)
    roots = 0
    total = 0
    for v in range(n):
        if qualifications[v] == top:
            roots += 1
        elif best[v] == -1:
            return -1
        else:
            total += best[v]
    if roots > 1:
        return -1
    return total
