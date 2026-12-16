from typing import Any, List, Optional


class SNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


class Solution:
    def __init__(self):
        self.head = None
        self.n = 0

    def push(self, x: int) -> None:
        self.head = SNode(x, self.head)
        self.n += 1

    def top(self) -> int:
        return -1 if self.head is None else self.head.val

    def pop(self) -> int:
        if self.head is None:
            return -1
        v = self.head.val
        self.head = self.head.next
        self.n -= 1
        return v

    def size(self) -> int:
        return self.n

    def isEmpty(self) -> bool:
        return self.head is None
