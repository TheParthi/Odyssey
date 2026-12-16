from typing import List


def solve(nums: List[int], k: int) -> int:
    count = 0
    for i in range(len(nums)):
        greater = 0
        for j in range(len(nums)):
            if nums[j] > nums[i]:
                greater += 1
        if greater >= k:
            count += 1
    return count
