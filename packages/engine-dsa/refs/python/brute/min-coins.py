import sys
from typing import List


def solve(coins: List[int], amount: int) -> int:
    sys.setrecursionlimit(10000)
    INF = float('inf')

    def f(i: int, rem: int) -> float:
        if i == 0:
            return rem // coins[0] if rem % coins[0] == 0 else INF
        best = f(i - 1, rem)
        if coins[i] <= rem:
            best = min(best, 1 + f(i, rem - coins[i]))
        return best

    out = f(len(coins) - 1, amount)
    return -1 if out == INF else int(out)
