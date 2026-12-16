from typing import List


def solve(startTime: List[int], endTime: List[int], profit: List[int]) -> int:
    order = sorted(range(len(startTime)), key=lambda i: endTime[i])
    m = len(order)
    dp = [0] * (m + 1)
    for i in range(1, m + 1):
        job = order[i - 1]
        lo, hi = 0, i - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if endTime[order[mid - 1]] <= startTime[job]:
                lo = mid
            else:
                hi = mid - 1
        dp[i] = max(dp[i - 1], dp[lo] + profit[job])
    return dp[m]
