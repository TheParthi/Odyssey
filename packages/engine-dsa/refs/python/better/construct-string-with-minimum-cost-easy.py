import sys
from typing import List


def solve(target: str, words: List[str], costs: List[int]) -> int:
    sys.setrecursionlimit(10000)
    n = len(target)
    memo = {}

    def cheapest(i: int) -> int:
        if i == n:
            return 0
        if i in memo:
            return memo[i]
        best = -1
        for w in range(len(words)):
            if target.startswith(words[w], i):
                rest = cheapest(i + len(words[w]))
                if rest != -1 and (best == -1 or costs[w] + rest < best):
                    best = costs[w] + rest
        memo[i] = best
        return best

    return cheapest(0)
