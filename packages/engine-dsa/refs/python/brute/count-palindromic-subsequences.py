import sys
from typing import List


def solve(s: str) -> int:
    sys.setrecursionlimit(20000)

    def count(i: int, j: int) -> int:
        if i > j:
            return 0
        if i == j:
            return 1
        if s[i] == s[j]:
            return count(i + 1, j) + count(i, j - 1) + 1
        return count(i + 1, j) + count(i, j - 1) - count(i + 1, j - 1)

    return count(0, len(s) - 1)
