from typing import List


def solve(wordsDict: List[str], word1: str, word2: str) -> int:
    same = word1 == word2
    last1 = last2 = -1
    best = len(wordsDict)
    for i, w in enumerate(wordsDict):
        if same and w == word1:
            if last1 != -1:
                best = min(best, i - last1)
            last1 = i
        elif w == word1:
            last1 = i
            if last2 != -1:
                best = min(best, i - last2)
        elif w == word2:
            last2 = i
            if last1 != -1:
                best = min(best, i - last1)
    return best
