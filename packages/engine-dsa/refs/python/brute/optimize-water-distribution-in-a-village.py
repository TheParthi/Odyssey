from typing import List


def solve(n: int, wells: List[int], pipes: List[List[int]]) -> int:
    m = len(pipes)
    best = float('inf')
    for mask in range(1 << m):
        comp = list(range(n + 1))
        cost = 0
        for j in range(m):
            if (mask >> j) & 1:
                a, b, c = pipes[j]
                cost += c
                old = comp[a]
                new = comp[b]
                comp = [new if x == old else x for x in comp]
        cheap = {}
        for h in range(1, n + 1):
            k = comp[h]
            if k not in cheap or wells[h - 1] < cheap[k]:
                cheap[k] = wells[h - 1]
        cost += sum(cheap.values())
        if cost < best:
            best = cost
    return best
