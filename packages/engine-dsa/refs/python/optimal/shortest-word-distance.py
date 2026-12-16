from typing import List


def solve(wordsDict: List[str], word1: str, word2: str) -> int:
    p1 = p2 = -1
    best = len(wordsDict)
    for i, w in enumerate(wordsDict):
        if w == word1:
            p1 = i
        elif w == word2:
            p2 = i
        if p1 != -1 and p2 != -1:
            best = min(best, abs(p1 - p2))
    return best
