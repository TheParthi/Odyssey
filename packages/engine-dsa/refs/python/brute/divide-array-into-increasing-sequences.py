from typing import List


def solve(nums: List[int], k: int) -> bool:
    most = 0
    for x in nums:
        count = 0
        for y in nums:
            if y == x:
                count += 1
        most = max(most, count)
    return most * k <= len(nums)
