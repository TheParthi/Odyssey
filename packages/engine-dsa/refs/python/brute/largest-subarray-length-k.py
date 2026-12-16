from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    best = 0
    for s in range(1, len(nums) - k + 1):
        for t in range(k):
            if nums[s + t] != nums[best + t]:
                if nums[s + t] > nums[best + t]:
                    best = s
                break
    return nums[best:best + k]
