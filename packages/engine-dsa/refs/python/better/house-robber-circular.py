from typing import Any, List, Optional
import sys

def solve(money: List[int]) -> int:
    n = len(money)
    if n == 1:
        return money[0]
    sys.setrecursionlimit(max(10000, 4 * n + 100))

    def line(lo, hi):
        memo = [-1] * n

        def best(i):
            if i < lo:
                return 0
            if i == lo:
                return money[lo]
            if memo[i] != -1:
                return memo[i]
            memo[i] = max(money[i] + best(i - 2), best(i - 1))
            return memo[i]

        return best(hi)

    return max(line(0, n - 2), line(1, n - 1))
