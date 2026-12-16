from typing import List


def solve(costs: List[List[int]]) -> int:
    k = len(costs[0])
    min1, min2, idx = 0, 0, -1
    for row in costs:
        a = b = float('inf')
        at = -1
        for c in range(k):
            cost = row[c] + (min2 if c == idx else min1)
            if cost < a:
                b, a, at = a, cost, c
            elif cost < b:
                b = cost
        min1, min2, idx = a, b, at
    return min1
