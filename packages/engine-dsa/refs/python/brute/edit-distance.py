import sys
from typing import List


def solve(start: str, target: str) -> int:
    sys.setrecursionlimit(20000)

    def ed(i: int, j: int) -> int:
        if i == 0:
            return j
        if j == 0:
            return i
        if start[i - 1] == target[j - 1]:
            return ed(i - 1, j - 1)
        return 1 + min(ed(i, j - 1), ed(i - 1, j), ed(i - 1, j - 1))

    return ed(len(start), len(target))
