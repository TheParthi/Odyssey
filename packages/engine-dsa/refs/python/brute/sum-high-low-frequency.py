from typing import List


def solve(nums: List[int]) -> int:
    most, least = 0, float("inf")
    for x in nums:
        count = 0
        for y in nums:
            if y == x:
                count += 1
        most = max(most, count)
        least = min(least, count)
    return most + least
