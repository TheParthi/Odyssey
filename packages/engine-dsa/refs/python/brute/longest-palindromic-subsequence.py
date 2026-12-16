import sys
from typing import List


def solve(s: str) -> int:
    sys.setrecursionlimit(20000)

    def best(i: int, j: int) -> int:
        if i > j:
            return 0
        if i == j:
            return 1
        if s[i] == s[j]:
            return 2 + best(i + 1, j - 1)
        return max(best(i + 1, j), best(i, j - 1))

    return best(0, len(s) - 1)
