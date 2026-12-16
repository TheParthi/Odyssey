from typing import Any, List, Optional


class Solution:
    def __init__(self):
        self.a = []
        self.t = -1

    def push(self, x: int) -> None:
        self.t += 1
        if self.t == len(self.a):
            self.a.append(x)
        else:
            self.a[self.t] = x

    def top(self) -> int:
        return -1 if self.t < 0 else self.a[self.t]

    def pop(self) -> int:
        if self.t < 0:
            return -1
        self.t -= 1
        return self.a[self.t + 1]

    def size(self) -> int:
        return self.t + 1

    def isEmpty(self) -> bool:
        return self.t < 0
