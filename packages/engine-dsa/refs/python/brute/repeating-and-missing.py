from typing import List


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    repeating = missing = -1
    for v in range(1, n + 1):
        count = 0
        for x in nums:
            if x == v:
                count += 1
        if count == 2:
            repeating = v
        elif count == 0:
            missing = v
    return [repeating, missing]
