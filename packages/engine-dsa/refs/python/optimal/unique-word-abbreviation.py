from typing import List


class ValidWordAbbr:
    def __init__(self, dictionary):
        self.groups = {}
        for w in dictionary:
            self.groups.setdefault(self.abbr(w), set()).add(w)

    @staticmethod
    def abbr(w):
        if len(w) <= 2:
            return w
        return w[0] + str(len(w) - 2) + w[-1]

    def is_unique(self, word):
        group = self.groups.get(self.abbr(word))
        if group is None:
            return True
        return len(group) == 1 and word in group


def solve(dictionary: List[str], queries: List[str]) -> List[bool]:
    checker = ValidWordAbbr(dictionary)
    return [checker.is_unique(w) for w in queries]
