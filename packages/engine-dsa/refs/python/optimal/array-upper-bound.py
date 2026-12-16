from typing import List


def solve(nums: List[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    ans = -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] <= target:
            if nums[mid] == target:
                ans = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return ans
