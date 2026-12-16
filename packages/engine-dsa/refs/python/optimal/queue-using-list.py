from typing import Any, List, Optional


class SNode:
    def __init__(self, val):
        self.val = val
        self.next = None


class Solution:
    def __init__(self):
        self.head = None
        self.tail = None
        self.n = 0

    def push(self, x: int) -> None:
        node = SNode(x)
        if self.tail is None:
            self.head = node
        else:
            self.tail.next = node
        self.tail = node
        self.n += 1

    def peek(self) -> int:
        return -1 if self.head is None else self.head.val

    def pop(self) -> int:
        if self.head is None:
            return -1
        v = self.head.val
        self.head = self.head.next
        self.n -= 1
        if self.head is None:
            self.tail = None
        return v

    def size(self) -> int:
        return self.n

    def isEmpty(self) -> bool:
        return self.head is None
