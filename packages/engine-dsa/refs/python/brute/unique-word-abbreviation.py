from typing import Any, List, Optional


class ValidWordAbbr:
    def __init__(self, dictionary):
        self.dict = dictionary

    @staticmethod
    def abbr(w):
        if len(w) <= 2:
            return w
        return w[0] + str(len(w) - 2) + w[-1]

    def is_unique(self, word):
        target = self.abbr(word)
        for d in self.dict:
            if self.abbr(d) == target and d != word:
                return False
        return True


def solve(dictionary: List[str], queries: List[str]) -> List[bool]:
    checker = ValidWordAbbr(dictionary)
    return [checker.is_unique(q) for q in queries]
