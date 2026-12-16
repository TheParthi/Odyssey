from typing import List


def solve(weights: List[int], w1: int, w2: int) -> int:
    can = [[False] * (w2 + 1) for _ in range(w1 + 1)]
    can[0][0] = True
    for wt in weights:
        prev = can
        can = [[prev[x][y] or (x >= wt and prev[x - wt][y]) or (y >= wt and prev[x][y - wt]) for y in range(w2 + 1)] for x in range(w1 + 1)]
    return max(x + y for x in range(w1 + 1) for y in range(w2 + 1) if can[x][y])
