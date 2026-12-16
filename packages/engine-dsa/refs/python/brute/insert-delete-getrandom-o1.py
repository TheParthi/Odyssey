from typing import Any, List, Optional

class Solution:
    def __init__(self):
        self.items = []

    def insert(self, a1: int) -> bool:
        if a1 in self.items:
            return False
        self.items.append(a1)
        return True

    def random(self, a1: int) -> int:
        i = a1 * len(self.items) // 100
        return self.items[i]

    def remove(self, a1: int) -> bool:
        if a1 not in self.items:
            return False
        at = self.items.index(a1)
        last = self.items.pop()
        if at < len(self.items):
            self.items[at] = last
        return True
