import sys
from typing import List


def solve(coins: List[int], maxJump: int) -> List[int]:
    sys.setrecursionlimit(10000)
    n = len(coins)
    INF = float('inf')
    memo = [None] * n
    nxt = [-1] * n

    def cheapest(i: int):
        if i == n - 1:
            return coins[i]
        if memo[i] is not None:
            return memo[i]
        best = INF
        for j in range(i + 1, min(n - 1, i + maxJump) + 1):
            if coins[j] != -1:
                rest = cheapest(j)
                if rest < best:
                    best = rest
                    nxt[i] = j
        memo[i] = best + coins[i]
        return memo[i]

    path = []
    if cheapest(0) == INF:
        return path
    i = 0
    while i != -1:
        path.append(i + 1)
        i = nxt[i]
    return path
