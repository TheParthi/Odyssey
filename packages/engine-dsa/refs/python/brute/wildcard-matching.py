import sys
from typing import List


def solve(str: str, pat: str) -> bool:
    sys.setrecursionlimit(20000)
    s = str

    def match(i: int, j: int) -> bool:
        if j == 0:
            return i == 0
        if pat[j - 1] == '*':
            return match(i, j - 1) or (i > 0 and match(i - 1, j))
        if i == 0:
            return False
        if pat[j - 1] == '?' or pat[j - 1] == s[i - 1]:
            return match(i - 1, j - 1)
        return False

    return match(len(s), len(pat))
