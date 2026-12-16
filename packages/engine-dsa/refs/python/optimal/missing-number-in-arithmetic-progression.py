from typing import List


def solve(arr: List[int]) -> int:
    n = len(arr)
    d = (arr[-1] - arr[0]) // n
    lo, hi = 0, n - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if arr[mid] == arr[0] + mid * d:
            lo = mid + 1
        else:
            hi = mid
    return arr[0] + lo * d
