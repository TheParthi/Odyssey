from typing import Any, List, Optional

class _Node:
    def __init__(self, val):
        self.val = val
        self.next = None

class Solution:
    def __init__(self):
        self.head = None

    def push(self, x: int) -> None:
        node = _Node(x)
        if self.head is None:
            self.head = node
        else:
            cur = self.head
            while cur.next is not None:
                cur = cur.next
            cur.next = node

    def peek(self) -> int:
        return -1 if self.head is None else self.head.val

    def pop(self) -> int:
        if self.head is None:
            return -1
        v = self.head.val
        self.head = self.head.next
        return v

    def size(self) -> int:
        n, c = 0, self.head
        while c is not None:
            n += 1
            c = c.next
        return n

    def isEmpty(self) -> bool:
        return self.head is None
