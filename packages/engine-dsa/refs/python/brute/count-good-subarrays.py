from typing import List


def solve(nums: List[int]) -> int:
    total = 0
    for i in range(len(nums)):
        or_value = 0
        for j in range(i, len(nums)):
            or_value |= nums[j]
            found = False
            for t in range(i, j + 1):
                if nums[t] == or_value:
                    found = True
            if found:
                total += 1
    return total
