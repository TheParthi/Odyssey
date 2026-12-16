from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    n = len(nums)
    full = (1 << n) - 1
    INF = float('inf')
    dp = [INF] * (full + 1)
    cnt = [0] * (full + 1)
    dp[0] = 0
    for mask in range(full):
        if dp[mask] == INF:
            continue
        i = cnt[mask]
        for v in range(max(0, i - k), min(n - 1, i + k) + 1):
            if (mask >> v) & 1:
                continue
            nxt = mask | (1 << v)
            cnt[nxt] = i + 1
            c = dp[mask] + abs(nums[i] - v)
            if c < dp[nxt]:
                dp[nxt] = c
    return dp[full]
