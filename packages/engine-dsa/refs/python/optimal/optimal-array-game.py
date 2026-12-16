from typing import Any, List, Optional
from collections import deque
import heapq

def solve(arr: List[int]) -> int:
    n = len(arr)
    dp = arr[:]
    for ln in range(2, n + 1):
        for i in range(n - ln + 1):
            j = i + ln - 1
            dp[i] = max(arr[i] - dp[i + 1], arr[j] - dp[i])
    return dp[0]
