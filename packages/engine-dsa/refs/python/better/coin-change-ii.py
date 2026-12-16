import sys
from typing import List


def solve(coins: List[int], amount: int) -> int:
    sys.setrecursionlimit(20000)
    cap = amount
    memo = [[-1] * (cap + 1) for _ in coins]

    def f(i: int, rem: int) -> int:
        if i == 0:
            return (1 if rem % coins[0] == 0 else 0)
        if memo[i][rem] != -1:
            return memo[i][rem]
        r = f(i - 1, rem)
        if coins[i] <= rem:
            r += f(i, rem - coins[i])
        memo[i][rem] = r
        return r

    return f(len(coins) - 1, cap)
