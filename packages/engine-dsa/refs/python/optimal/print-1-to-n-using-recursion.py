from typing import Any, List, Optional

def solve(n: int) -> List[int]:
    out = []
    def show(i):
        if i == 0:
            return
        show(i - 1)
        out.append(i)
    show(n)
    return out
