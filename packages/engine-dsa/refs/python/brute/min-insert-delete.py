import sys
from typing import List


def solve(str1: str, str2: str) -> int:
    sys.setrecursionlimit(20000)

    def ops(i: int, j: int) -> int:
        if i == 0 or j == 0:
            return i + j
        if str1[i - 1] == str2[j - 1]:
            return ops(i - 1, j - 1)
        return 1 + min(ops(i - 1, j), ops(i, j - 1))

    return ops(len(str1), len(str2))
