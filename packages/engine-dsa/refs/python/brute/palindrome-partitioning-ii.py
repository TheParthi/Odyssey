import sys
from typing import List


def solve(s: str) -> int:
    sys.setrecursionlimit(20000)
    n = len(s)

    def is_pal(a: int, b: int) -> bool:
        t = s[a:b + 1]
        return t == t[::-1]

    def f(i: int) -> float:
        if i == n:
            return 0
        best = float('inf')
        for j in range(i, n):
            if is_pal(i, j):
                best = min(best, 1 + f(j + 1))
        return best

    return int(f(0) - 1)
