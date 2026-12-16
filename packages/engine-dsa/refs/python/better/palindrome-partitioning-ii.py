import sys
from typing import List


def solve(s: str) -> int:
    sys.setrecursionlimit(20000)
    n = len(s)
    memo = [-1] * n

    def is_pal(a: int, b: int) -> bool:
        t = s[a:b + 1]
        return t == t[::-1]

    def f(i: int) -> float:
        if i == n:
            return 0
        if memo[i] != -1:
            return memo[i]
        best = float('inf')
        for j in range(i, n):
            if is_pal(i, j):
                best = min(best, 1 + f(j + 1))
        memo[i] = best
        return best

    return int(f(0) - 1)
