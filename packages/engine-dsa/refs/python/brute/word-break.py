import sys
from typing import List


def solve(s: str, wordDict: List[str]) -> bool:
    sys.setrecursionlimit(20000)
    words = set(wordDict)

    def can(start: int) -> bool:
        if start == len(s):
            return True
        for end in range(start + 1, len(s) + 1):
            if s[start:end] in words and can(end):
                return True
        return False

    return can(0)
