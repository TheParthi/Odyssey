import sys
from typing import List


def solve(s: str, t: str) -> int:
    sys.setrecursionlimit(20000)
    MOD = 1000000007

    def ways(i: int, j: int) -> int:
        if j == 0:
            return 1
        if i < j:
            return 0
        if s[i - 1] == t[j - 1]:
            return (ways(i - 1, j - 1) + ways(i - 1, j)) % MOD
        return ways(i - 1, j)

    return ways(len(s), len(t))
