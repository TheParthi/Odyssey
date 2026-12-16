from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    n = len(nums)
    if n == 0:
        return nums
    k %= n
    for _ in range(k):
        first = nums[0]
        for i in range(1, n):
            nums[i - 1] = nums[i]
        nums[n - 1] = first
    return nums
