from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    n = len(nums)
    if n == 0:
        return nums

    def rev(i, j):
        while i < j:
            nums[i], nums[j] = nums[j], nums[i]
            i += 1
            j -= 1

    k %= n
    rev(0, k - 1)
    rev(k, n - 1)
    rev(0, n - 1)
    return nums
