from typing import Any, List, Optional

def solve(k: int, n: int) -> List[List[int]]:
    out: List[List[int]] = []
    picked: List[int] = []

    def go(start: int, left: int) -> None:
        if len(picked) == k:
            if left == 0:
                out.append(picked[:])
            return
        for d in range(start, 10):
            if d > left:
                break
            picked.append(d)
            go(d + 1, left - d)
            picked.pop()

    go(1, n)
    return out
