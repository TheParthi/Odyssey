from typing import Any, List, Optional

class _Node:
    def __init__(self, val):
        self.val = val
        self.next = None

class Solution:
    def __init__(self):
        self.head = None

    def _tail(self):
        prev, last = None, self.head
        while last is not None and last.next is not None:
            prev, last = last, last.next
        return prev, last

    def push(self, x: int) -> None:
        _, last = self._tail()
        node = _Node(x)
        if last is None:
            self.head = node
        else:
            last.next = node

    def top(self) -> int:
        _, last = self._tail()
        return -1 if last is None else last.val

    def pop(self) -> int:
        prev, last = self._tail()
        if last is None:
            return -1
        if prev is not None:
            prev.next = None
        else:
            self.head = None
        return last.val

    def size(self) -> int:
        n, c = 0, self.head
        while c is not None:
            n += 1
            c = c.next
        return n

    def isEmpty(self) -> bool:
        return self.head is None
