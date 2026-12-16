from typing import List


def solve(nums: List[int]) -> int:
    pairs = {}
    for x in nums:
        for y in nums:
            both = x & y
            pairs[both] = pairs.get(both, 0) + 1
    count = 0
    for z in nums:
        for mask, ways in pairs.items():
            if mask & z == 0:
                count += ways
    return count
