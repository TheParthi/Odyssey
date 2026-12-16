from typing import List


def solve(nums: List[int], k: int) -> int:
    present = set(nums)
    missing = 0
    x = nums[0]
    while missing < k:
        x += 1
        if x not in present:
            missing += 1
    return x
