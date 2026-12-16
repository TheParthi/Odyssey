import sys
from typing import List


def solve(str1: str, str2: str) -> str:
    sys.setrecursionlimit(20000)

    def scs(i: int, j: int) -> str:
        if i == 0 or j == 0:
            return str1[:i] + str2[:j]
        if str1[i - 1] == str2[j - 1]:
            return scs(i - 1, j - 1) + str1[i - 1]
        a = scs(i - 1, j) + str1[i - 1]
        b = scs(i, j - 1) + str2[j - 1]
        return a if len(a) <= len(b) else b

    return scs(len(str1), len(str2))
