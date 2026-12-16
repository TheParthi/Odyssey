from typing import Any, List, Optional

def solve(nums: List[int]) -> List[List[int]]:
    a = sorted(nums)
    out: List[List[int]] = []
    picked: List[int] = []

    def go(start: int) -> None:
        out.append(picked[:])
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue
            picked.append(a[i])
            go(i + 1)
            picked.pop()

    go(0)
    return out
