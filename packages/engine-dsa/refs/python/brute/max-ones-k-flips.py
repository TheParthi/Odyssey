from typing import List


def solve(nums: List[int], k: int) -> int:
    best = 0
    for i in range(len(nums)):
        zeros = 0
        for j in range(i, len(nums)):
            if nums[j] == 0:
                zeros += 1
            if zeros > k:
                break
            best = max(best, j - i + 1)
    return best
