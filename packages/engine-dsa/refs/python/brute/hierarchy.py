from typing import List


def solve(qualifications: List[int], applications: List[List[int]]) -> int:
    n = len(qualifications)
    top = max(qualifications)
    roots = 0
    total = 0
    for v in range(n):
        if qualifications[v] == top:
            roots += 1
            continue
        cheapest = -1
        for boss, worker, cost in applications:
            if worker == v and (cheapest == -1 or cost < cheapest):
                cheapest = cost
        if cheapest == -1:
            return -1
        total += cheapest
    if roots > 1:
        return -1
    return total
