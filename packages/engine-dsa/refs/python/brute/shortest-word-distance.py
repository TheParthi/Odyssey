from typing import Any, List, Optional


def solve(wordsDict: List[str], word1: str, word2: str) -> int:
    n = len(wordsDict)
    best = n
    for i in range(n):
        if wordsDict[i] == word1:
            for j in range(n):
                if wordsDict[j] == word2:
                    best = min(best, abs(i - j))
    return best
