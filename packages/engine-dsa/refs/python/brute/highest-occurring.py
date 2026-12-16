from typing import List


def solve(nums: List[int]) -> int:
    best, best_count = nums[0], 0
    for x in nums:
        count = 0
        for y in nums:
            if y == x:
                count += 1
        if count > best_count or (count == best_count and x < best):
            best, best_count = x, count
    return best
