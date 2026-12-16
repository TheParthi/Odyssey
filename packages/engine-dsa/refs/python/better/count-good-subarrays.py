from typing import List


def solve(nums: List[int]) -> int:
    total = 0
    for i in range(len(nums)):
        or_value = 0
        inside = set()
        for j in range(i, len(nums)):
            or_value |= nums[j]
            inside.add(nums[j])
            if or_value in inside:
                total += 1
    return total
