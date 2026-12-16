from typing import Any, List, Optional


def solve(n: int) -> List[int]:
    out = []

    def show(i):
        if i > n:
            return
        out.append(i)
        show(i + 1)

    show(1)
    return out
