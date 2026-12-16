from typing import Any, List, Optional

def solve(candidates: List[int], target: int) -> List[List[int]]:
    nums = sorted(candidates)
    out: List[List[int]] = []
    pick: List[int] = []

    def go(start: int, remain: int) -> None:
        if remain == 0:
            out.append(pick[:])
            return
        j = start
        while j < len(nums) and nums[j] <= remain:
            pick.append(nums[j])
            go(j, remain - nums[j])
            pick.pop()
            j += 1

    go(0, target)
    return out
