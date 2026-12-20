from typing import List


def solve(nums: List[int]) -> List[int]:
    def go(l: int, r: int) -> None:
        if l >= r:
            return
        nums[l], nums[r] = nums[r], nums[l]
        go(l + 1, r - 1)

    go(0, len(nums) - 1)
    return nums
