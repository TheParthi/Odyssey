from typing import Any, List, Optional
from collections import deque
import heapq

def solve(contracts: List[List[int]]) -> int:
    jobs = sorted(contracts, key=lambda j: j[1])
    dp = [0]
    for k in range(len(jobs)):
        lo, hi = 0, k
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if jobs[mid - 1][1] < jobs[k][0]:
                lo = mid
            else:
                hi = mid - 1
        dp.append(max(dp[k], dp[lo] + jobs[k][2]))
    return dp[len(jobs)]
