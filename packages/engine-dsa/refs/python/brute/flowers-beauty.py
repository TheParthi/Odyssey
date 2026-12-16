from typing import List


def solve(nums: List[int]) -> List[int]:
    best = -1
    count = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            diff = abs(nums[i] - nums[j])
            if diff > best:
                best = diff
                count = 1
            elif diff == best:
                count += 1
    return [best, count]
