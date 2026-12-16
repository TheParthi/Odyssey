from typing import List


class Solution:
    def __init__(self, vec: List[List[int]]):
        self.items: List[int] = [x for row in vec for x in row]
        self.pos = 0

    def next(self) -> int:
        x = self.items[self.pos]
        self.pos += 1
        return x

    def hasNext(self) -> bool:
        return self.pos < len(self.items)
