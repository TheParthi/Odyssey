from typing import List


def solve(nums: List[int], k: int) -> int:
    for cap in range(max(nums), sum(nums) + 1):
        parts, total = 1, 0
        for x in nums:
            if total + x > cap:
                parts += 1
                total = x
            else:
                total += x
        if parts <= k:
            return cap
    return sum(nums)
