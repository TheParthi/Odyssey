from typing import List


def solve(nums: List[int], k: int, q: int) -> int:
    count = 0
    n = len(nums)
    for i in range(n):
        for j in range(i, n):
            if nums[j] > q:
                break
            if j - i + 1 >= k:
                count += 1
    return count
