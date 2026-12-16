from typing import List


def solve(arr: List[int]) -> int:
    lo, hi = 0, len(arr) - 1
    ans = -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] < mid:
            lo = mid + 1
        else:
            if arr[mid] == mid:
                ans = mid
            hi = mid - 1
    return ans
