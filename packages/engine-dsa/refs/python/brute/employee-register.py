from typing import Any, List, Optional

class Solution:
    def __init__(self):
        self.rows = []

    def count(self) -> str:
        return str(len(self.rows))

    def addBack(self, a1: str, a2: str, a3: str, a4: str, a5: int, a6: str) -> str:
        self.rows.append([a1, a2, a3, a4, str(a5), a6])
        return "null"

    def addFront(self, a1: str, a2: str, a3: str, a4: str, a5: int, a6: str) -> str:
        self.rows.insert(0, [a1, a2, a3, a4, str(a5), a6])
        return "null"

    def printForward(self) -> List[str]:
        if not self.rows:
            return ["EMPTY"]
        return [",".join(r) for r in self.rows]

    def printReverse(self) -> List[str]:
        if not self.rows:
            return ["EMPTY"]
        return [",".join(r) for r in self.rows][::-1]

    def removeBack(self) -> str:
        if not self.rows:
            return "UNDERFLOW"
        return self.rows.pop()[0]

    def removeFront(self) -> str:
        if not self.rows:
            return "UNDERFLOW"
        return self.rows.pop(0)[0]
