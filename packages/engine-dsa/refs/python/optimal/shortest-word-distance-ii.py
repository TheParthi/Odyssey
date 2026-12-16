from typing import List


class WordDistance:
    def __init__(self, words):
        self.pos = {}
        for k, w in enumerate(words):
            self.pos.setdefault(w, []).append(k)

    def shortest(self, w1, w2):
        a, b = self.pos[w1], self.pos[w2]
        i = j = 0
        best = float('inf')
        while i < len(a) and j < len(b):
            best = min(best, abs(a[i] - b[j]))
            if a[i] < b[j]:
                i += 1
            else:
                j += 1
        return best


def solve(wordsDict: List[str], queries: List[List[str]]) -> List[int]:
    wd = WordDistance(wordsDict)
    return [wd.shortest(a, b) for a, b in queries]
