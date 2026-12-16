from typing import List


def solve(nums: List[int]) -> int:
    last = {}
    left = 0
    count = 0
    for right, x in enumerate(nums):
        if x in last and last[x] >= left:
            left = last[x] + 1
        last[x] = right
        count += right - left + 1
    return count
