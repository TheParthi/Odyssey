from typing import List


def solve(nums: List[int], k: int) -> int:
    need = k
    for i in range(1, len(nums)):
        gap = nums[i] - nums[i - 1] - 1
        if need <= gap:
            return nums[i - 1] + need
        need -= gap
    return nums[-1] + need
