import sys
from typing import List


def solve(str: str, pat: str) -> bool:
    sys.setrecursionlimit(20000)
    s = str
    memo = [[None] * (len(pat) + 1) for _ in range(len(s) + 1)]

    def match(i: int, j: int) -> bool:
        if j == 0:
            return i == 0
        if memo[i][j] is not None:
            return memo[i][j]
        ok = False
        if pat[j - 1] == '*':
            ok = match(i, j - 1) or (i > 0 and match(i - 1, j))
        elif i > 0 and (pat[j - 1] == '?' or pat[j - 1] == s[i - 1]):
            ok = match(i - 1, j - 1)
        memo[i][j] = ok
        return ok

    return match(len(s), len(pat))
