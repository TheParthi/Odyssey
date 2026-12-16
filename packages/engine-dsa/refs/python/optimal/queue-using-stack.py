from typing import Any, List, Optional


class Solution:
    def __init__(self):
        self.ins = []
        self.outs = []

    def _shift(self):
        if not self.outs:
            while self.ins:
                self.outs.append(self.ins.pop())

    def push(self, x: int) -> None:
        self.ins.append(x)

    def peek(self) -> int:
        self._shift()
        return self.outs[-1] if self.outs else -1

    def pop(self) -> int:
        self._shift()
        return self.outs.pop() if self.outs else -1

    def size(self) -> int:
        return len(self.ins) + len(self.outs)

    def isEmpty(self) -> bool:
        return not self.ins and not self.outs
