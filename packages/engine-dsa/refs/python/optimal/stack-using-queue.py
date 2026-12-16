from typing import Any, List, Optional

from collections import deque


class Solution:
    def __init__(self):
        self.q = deque()

    def push(self, x: int) -> None:
        self.q.append(x)
        for _ in range(len(self.q) - 1):
            self.q.append(self.q.popleft())

    def top(self) -> int:
        return self.q[0] if self.q else -1

    def pop(self) -> int:
        return self.q.popleft() if self.q else -1

    def size(self) -> int:
        return len(self.q)

    def isEmpty(self) -> bool:
        return not self.q
