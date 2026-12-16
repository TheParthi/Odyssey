from typing import Any, List, Optional

class Solution:
    def __init__(self):
        self.items = []
        self.where = {}

    def insert(self, a1: int) -> bool:
        if a1 in self.where:
            return False
        self.where[a1] = len(self.items)
        self.items.append(a1)
        return True

    def random(self, a1: int) -> int:
        i = a1 * len(self.items) // 100
        return self.items[i]

    def remove(self, a1: int) -> bool:
        if a1 not in self.where:
            return False
        at = self.where[a1]
        last = self.items[-1]
        self.items[at] = last
        self.where[last] = at
        self.items.pop()
        del self.where[a1]
        return True
