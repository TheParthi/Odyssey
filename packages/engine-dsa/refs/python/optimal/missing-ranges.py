from typing import List


def solve(nums: List[int], lower: int, upper: int) -> List[List[int]]:
    out = []
    prev = lower - 1
    for i in range(len(nums) + 1):
        cur = nums[i] if i < len(nums) else upper + 1
        if cur - prev >= 2:
            out.append([prev + 1, cur - 1])
        prev = cur
    return out
