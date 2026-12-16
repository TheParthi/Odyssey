from typing import Any, List, Optional
from collections import deque
import heapq

def solve(comp: List[List[int]]) -> int:
    MOD = 1000000007
    n = len(comp)
    full = (1 << n) - 1
    dp = [0] * (full + 1)
    dp[0] = 1
    for mask in range(full):
        if dp[mask] == 0:
            continue
        i = bin(mask).count('1')
        for j in range(n):
            if comp[i][j] == 1 and not (mask >> j) & 1:
                nm = mask | (1 << j)
                dp[nm] = (dp[nm] + dp[mask]) % MOD
    return dp[full]
