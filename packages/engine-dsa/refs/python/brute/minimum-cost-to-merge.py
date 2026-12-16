from typing import List


def go(cur):
    if len(cur) == 1:
        return 0
    best = float('inf')
    for i in range(len(cur)):
        for j in range(i + 1, len(cur)):
            a = cur[i]
            b = cur[j]
            cost = len(a) + len(b) + abs(a[(len(a) - 1) >> 1] - b[(len(b) - 1) >> 1])
            merged = sorted(a + b)
            rest = [cur[k] for k in range(len(cur)) if k != i and k != j]
            best = min(best, cost + go(rest + [merged]))
    return best


def solve(lists: List[List[int]]) -> int:
    return go(lists)
