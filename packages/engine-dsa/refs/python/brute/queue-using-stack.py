from typing import Any, List, Optional

class Solution:
    def __init__(self):
        self.s = []
        self.help = []

    def push(self, x: int) -> None:
        while self.s:
            self.help.append(self.s.pop())
        self.s.append(x)
        while self.help:
            self.s.append(self.help.pop())

    def peek(self) -> int:
        return -1 if not self.s else self.s[-1]

    def pop(self) -> int:
        return -1 if not self.s else self.s.pop()

    def size(self) -> int:
        return len(self.s)

    def isEmpty(self) -> bool:
        return len(self.s) == 0
