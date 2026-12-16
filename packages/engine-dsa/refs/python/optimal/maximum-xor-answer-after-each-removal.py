from typing import List


def solve(nums: List[int], maximumBit: int) -> List[int]:
    mask = (1 << maximumBit) - 1
    x = 0
    for v in nums:
        x ^= v
    ans = []
    for q in range(len(nums)):
        ans.append(x ^ mask)
        x ^= nums[len(nums) - 1 - q]
    return ans
