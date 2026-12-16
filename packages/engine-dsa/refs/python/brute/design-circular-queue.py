from typing import Any, List, Optional

class Solution:
    def __init__(self, k: int):
        self.cap = k
        self.items = []

    def enqueue(self, a1: int) -> bool:
        if len(self.items) == self.cap:
            return False
        self.items.append(a1)
        return True

    def full(self) -> bool:
        return len(self.items) == self.cap

    def rear(self) -> int:
        if not self.items:
            return -1
        return self.items[-1]

    def dequeue(self) -> bool:
        if not self.items:
            return False
        for i in range(len(self.items) - 1):
            self.items[i] = self.items[i + 1]
        self.items.pop()
        return True

    def front(self) -> int:
        if not self.items:
            return -1
        return self.items[0]

    def empty(self) -> bool:
        return len(self.items) == 0
