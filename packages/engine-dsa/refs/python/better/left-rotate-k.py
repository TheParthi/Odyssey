from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    n = len(nums)
    if n == 0:
        return nums
    k %= n
    temp = nums[:k]
    for i in range(k, n):
        nums[i - k] = nums[i]
    for j in range(k):
        nums[n - k + j] = temp[j]
    return nums
