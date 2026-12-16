from typing import List


def solve(nums: List[int], target: int) -> int:
    a = sorted(nums)
    count = 0
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            limit = target - a[i] - a[j]
            lo, hi = j + 1, len(a)
            while lo < hi:
                mid = (lo + hi) // 2
                if a[mid] < limit:
                    lo = mid + 1
                else:
                    hi = mid
            count += lo - j - 1
    return count
