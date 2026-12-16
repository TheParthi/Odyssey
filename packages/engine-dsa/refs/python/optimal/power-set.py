from typing import Any, List, Optional

def solve(nums: List[int]) -> List[List[int]]:
    out: List[List[int]] = []
    picked: List[int] = []

    def go(i: int) -> None:
        if i == len(nums):
            out.append(picked[:])
            return
        go(i + 1)
        picked.append(nums[i])
        go(i + 1)
        picked.pop()

    go(0)
    return out
