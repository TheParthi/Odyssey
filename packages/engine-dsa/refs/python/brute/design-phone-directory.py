from typing import Any, List, Optional

class Solution:
    def __init__(self, max: int):
        self.free = list(range(max))

    def get(self) -> int:
        if not self.free:
            return -1
        return self.free.pop(0)

    def release(self, a1: int) -> None:
        if a1 not in self.free:
            self.free.append(a1)

    def check(self, a1: int) -> bool:
        return a1 in self.free
