from typing import List


def solve(beacons: List[List[int]]) -> int:
    b = sorted(beacons, key=lambda p: p[0])
    n = len(b)
    dp = [0] * n
    best = n
    for i in range(n):
        reach = b[i][0] - b[i][1]
        lo, hi, j = 0, i - 1, -1
        while lo <= hi:
            mid = (lo + hi) >> 1
            if b[mid][0] < reach:
                j = mid
                lo = mid + 1
            else:
                hi = mid - 1
        dp[i] = dp[j] + (i - j - 1) if j >= 0 else i
        best = min(best, dp[i] + (n - 1 - i))
    return best
