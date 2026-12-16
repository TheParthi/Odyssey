from typing import List


def solve(nums: List[int], k: int) -> float:
    best = float('-inf')
    n = len(nums)
    for i in range(n):
        total = 0
        for j in range(i, n):
            total += nums[j]
            length = j - i + 1
            if length >= k and total / length > best:
                best = total / length
    return best
