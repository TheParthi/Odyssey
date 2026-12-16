import sys
from typing import List


def solve(s: str) -> int:
    sys.setrecursionlimit(20000)

    def ins(i: int, j: int) -> int:
        if i >= j:
            return 0
        if s[i] == s[j]:
            return ins(i + 1, j - 1)
        return 1 + min(ins(i + 1, j), ins(i, j - 1))

    return ins(0, len(s) - 1)
