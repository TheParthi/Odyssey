import sys
from typing import List


def solve(a: List[str], b: List[str]) -> bool:
    sys.setrecursionlimit(10000)
    lists = [a, b]
    memo = {}

    def wins(word: str, player: int) -> bool:
        if word in memo:
            return memo[word]
        result = False
        for w in lists[player]:
            if w > word and (w[0] == word[0] or ord(w[0]) == ord(word[0]) + 1):
                if not wins(w, 1 - player):
                    result = True
                    break
        memo[word] = result
        return result

    return not wins(a[0], 1)
