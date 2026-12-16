from typing import List


class Solution:
    def __init__(self, vec: List[List[int]]):
        self.vec = vec
        self.row = 0
        self.col = 0

    def _skip_empty(self) -> None:
        while self.row < len(self.vec) and self.col == len(self.vec[self.row]):
            self.row += 1
            self.col = 0

    def next(self) -> int:
        self._skip_empty()
        x = self.vec[self.row][self.col]
        self.col += 1
        return x

    def hasNext(self) -> bool:
        self._skip_empty()
        return self.row < len(self.vec)
