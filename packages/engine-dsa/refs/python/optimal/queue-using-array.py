from typing import Any, List, Optional


class Solution:
    def __init__(self, cap: int):
        self.cap = cap
        self.a = [0] * cap
        self.front = 0
        self.count = 0

    def push(self, x: int) -> None:
        if self.count < self.cap:
            self.a[(self.front + self.count) % self.cap] = x
            self.count += 1

    def peek(self) -> int:
        return -1 if self.count == 0 else self.a[self.front]

    def pop(self) -> int:
        if self.count == 0:
            return -1
        v = self.a[self.front]
        self.front = (self.front + 1) % self.cap
        self.count -= 1
        return v

    def size(self) -> int:
        return self.count

    def isEmpty(self) -> bool:
        return self.count == 0
