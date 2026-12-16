from typing import List, Optional


class MaxStack:
    def __init__(self) -> None:
        self.st: List[int] = []

    def push(self, x: int) -> None:
        self.st.append(x)

    def pop(self) -> int:
        return self.st.pop()

    def top(self) -> int:
        return self.st[-1]

    def peekMax(self) -> int:
        return max(self.st)

    def popMax(self) -> int:
        at = len(self.st) - 1
        for i in range(len(self.st) - 2, -1, -1):
            if self.st[i] > self.st[at]:
                at = i
        return self.st.pop(at)


def solve(ops: List["Op"]) -> List[Optional[int]]:
    ms = MaxStack()
    out: List[Optional[int]] = []
    for o in ops:
        if o.op == "push":
            ms.push(o.a1)
            out.append(None)
        else:
            out.append(getattr(ms, o.op)())
    return out
