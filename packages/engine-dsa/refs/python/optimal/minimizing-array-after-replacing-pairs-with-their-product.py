from typing import List


def solve(nums: List[int], k: int) -> int:
    if 0 in nums:
        return 1
    count = 1
    cur = nums[0]
    for x in nums[1:]:
        if cur * x <= k:
            cur *= x
        else:
            cur = x
            count += 1
    return count
