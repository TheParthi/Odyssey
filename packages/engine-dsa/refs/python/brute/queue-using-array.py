from typing import Any, List, Optional

class Solution:
    def __init__(self, cap: int):
        self.cap = cap
        self.a = []

    def push(self, x: int) -> None:
        if len(self.a) < self.cap:
            self.a.append(x)

    def peek(self) -> int:
        return -1 if not self.a else self.a[0]

    def pop(self) -> int:
        if not self.a:
            return -1
        v = self.a[0]
        for i in range(1, len(self.a)):
            self.a[i - 1] = self.a[i]
        self.a.pop()
        return v

    def size(self) -> int:
        return len(self.a)

    def isEmpty(self) -> bool:
        return len(self.a) == 0
