from typing import Any, List, Optional


class WordDistance:
    def __init__(self, words_dict):
        self.words = words_dict

    def shortest(self, word1, word2):
        words = self.words
        best = float('inf')
        for i in range(len(words)):
            for j in range(len(words)):
                if words[i] == word1 and words[j] == word2:
                    best = min(best, abs(i - j))
        return best


def solve(wordsDict: List[str], queries: List[List[str]]) -> List[int]:
    wd = WordDistance(wordsDict)
    return [wd.shortest(w1, w2) for w1, w2 in queries]
