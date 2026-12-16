from typing import Any, List, Optional

def solve(candidates: List[int], target: int) -> List[List[int]]:
    a = sorted(candidates)
    out: List[List[int]] = []
    picked: List[int] = []

    def go(start: int, left: int) -> None:
        if left == 0:
            out.append(picked[:])
            return
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue
            if a[i] > left:
                break
            picked.append(a[i])
            go(i + 1, left - a[i])
            picked.pop()

    go(0, target)
    return out
