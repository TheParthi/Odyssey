from typing import Any, List, Optional
from collections import deque

class Solution:
    def __init__(self):
        self.q = deque()
        self.q2 = deque()

    def push(self, x: int) -> None:
        self.q.append(x)

    def _take(self, keep: bool) -> int:
        if not self.q:
            return -1
        while len(self.q) > 1:
            self.q2.append(self.q.popleft())
        last = self.q.popleft()
        if keep:
            self.q2.append(last)
        self.q, self.q2 = self.q2, self.q
        return last

    def top(self) -> int:
        return self._take(True)

    def pop(self) -> int:
        return self._take(False)

    def size(self) -> int:
        return len(self.q)

    def isEmpty(self) -> bool:
        return len(self.q) == 0
