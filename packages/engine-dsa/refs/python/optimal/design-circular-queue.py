from typing import Any, List, Optional

class Solution:
    def __init__(self, k: int):
        self.cap = k
        self.slots = [0] * k
        self.head = 0
        self.count = 0

    def enqueue(self, a1: int) -> bool:
        if self.count == self.cap:
            return False
        self.slots[(self.head + self.count) % self.cap] = a1
        self.count += 1
        return True

    def full(self) -> bool:
        return self.count == self.cap

    def rear(self) -> int:
        if self.count == 0:
            return -1
        return self.slots[(self.head + self.count - 1) % self.cap]

    def dequeue(self) -> bool:
        if self.count == 0:
            return False
        self.head = (self.head + 1) % self.cap
        self.count -= 1
        return True

    def front(self) -> int:
        if self.count == 0:
            return -1
        return self.slots[self.head]

    def empty(self) -> bool:
        return self.count == 0
