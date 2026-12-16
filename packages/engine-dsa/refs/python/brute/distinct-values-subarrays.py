from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    for i in range(len(nums)):
        seen = set()
        for j in range(i, len(nums)):
            if nums[j] in seen:
                break
            seen.add(nums[j])
            count += 1
    return count
