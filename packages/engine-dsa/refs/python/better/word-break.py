import sys
from typing import List


def solve(s: str, wordDict: List[str]) -> bool:
    sys.setrecursionlimit(20000)
    words = set(wordDict)
    memo = [None] * len(s)

    def can(start: int) -> bool:
        if start == len(s):
            return True
        if memo[start] is not None:
            return memo[start]
        for end in range(start + 1, len(s) + 1):
            if s[start:end] in words and can(end):
                memo[start] = True
                return True
        memo[start] = False
        return False

    return can(0)
