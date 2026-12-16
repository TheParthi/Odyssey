from typing import Any, List, Optional

class Solution:
    def __init__(self):
        self.a = []

    def push(self, x: int) -> None:
        self.a = self.a + [x]

    def top(self) -> int:
        return -1 if not self.a else self.a[-1]

    def pop(self) -> int:
        if not self.a:
            return -1
        v = self.a[-1]
        self.a = self.a[:-1]
        return v

    def size(self) -> int:
        return len(self.a)

    def isEmpty(self) -> bool:
        return len(self.a) == 0
