from typing import List


def solve(wordsDict: List[str], word1: str, word2: str) -> int:
    n = len(wordsDict)
    best = n
    for i in range(n):
        for j in range(n):
            if i != j and wordsDict[i] == word1 and wordsDict[j] == word2:
                best = min(best, abs(i - j))
    return best
