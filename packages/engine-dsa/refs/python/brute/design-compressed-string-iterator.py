from typing import Any, List, Optional


class Solution:
    def __init__(self, compressed: str):
        self.chars = []
        i = 0
        n = len(compressed)
        while i < n:
            ch = compressed[i]
            i += 1
            count = 0
            while i < n and '0' <= compressed[i] <= '9':
                count = count * 10 + int(compressed[i])
                i += 1
            for _ in range(count):
                self.chars.append(ch)
        self.pos = 0

    def next(self) -> str:
        if self.pos >= len(self.chars):
            return ' '
        ch = self.chars[self.pos]
        self.pos += 1
        return ch

    def hasNext(self) -> bool:
        return self.pos < len(self.chars)
