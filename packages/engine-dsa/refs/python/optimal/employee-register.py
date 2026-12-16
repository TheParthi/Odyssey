from typing import Any, List, Optional

class _Node:
    __slots__ = ('rec', 'prev', 'next')
    def __init__(self, rec, prev, nxt):
        self.rec = rec
        self.prev = prev
        self.next = nxt

class Solution:
    def __init__(self):
        self.head = None
        self.tail = None
        self.size = 0

    def count(self) -> str:
        return str(self.size)

    def addBack(self, a1: str, a2: str, a3: str, a4: str, a5: int, a6: str) -> str:
        node = _Node([a1, a2, a3, a4, str(a5), a6], self.tail, None)
        if self.tail is None:
            self.head = node
        else:
            self.tail.next = node
        self.tail = node
        self.size += 1
        return 'null'

    def addFront(self, a1: str, a2: str, a3: str, a4: str, a5: int, a6: str) -> str:
        node = _Node([a1, a2, a3, a4, str(a5), a6], None, self.head)
        if self.head is None:
            self.tail = node
        else:
            self.head.prev = node
        self.head = node
        self.size += 1
        return 'null'

    def printForward(self) -> List[str]:
        lines = []
        node = self.head
        while node is not None:
            lines.append(','.join(node.rec))
            node = node.next
        return lines if lines else ['EMPTY']

    def printReverse(self) -> List[str]:
        lines = []
        node = self.tail
        while node is not None:
            lines.append(','.join(node.rec))
            node = node.prev
        return lines if lines else ['EMPTY']

    def removeBack(self) -> str:
        if self.tail is None:
            return 'UNDERFLOW'
        gone = self.tail
        self.tail = gone.prev
        if self.tail is None:
            self.head = None
        else:
            self.tail.next = None
        self.size -= 1
        return gone.rec[0]

    def removeFront(self) -> str:
        if self.head is None:
            return 'UNDERFLOW'
        gone = self.head
        self.head = gone.next
        if self.head is None:
            self.tail = None
        else:
            self.head.prev = None
        self.size -= 1
        return gone.rec[0]
