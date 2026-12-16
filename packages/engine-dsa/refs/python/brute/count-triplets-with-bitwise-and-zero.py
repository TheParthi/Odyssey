from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    for x in nums:
        for y in nums:
            for z in nums:
                if x & y & z == 0:
                    count += 1
    return count
