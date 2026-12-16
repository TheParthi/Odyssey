from typing import List


def solve(lists: List[List[int]]) -> int:
    k = len(lists)
    full = (1 << k) - 1
    size = [0] * (full + 1)
    mid = [0] * (full + 1)
    dp = [float('inf')] * (full + 1)
    for s in range(1, full + 1):
        allv = sorted(x for i in range(k) if (s >> i) & 1 for x in lists[i])
        size[s] = len(allv)
        mid[s] = allv[(len(allv) - 1) >> 1]
        if s & (s - 1) == 0:
            dp[s] = 0
            continue
        a = (s - 1) & s
        while a > 0:
            b = s ^ a
            if a >= b:
                dp[s] = min(dp[s], dp[a] + dp[b] + size[s] + abs(mid[a] - mid[b]))
            a = (a - 1) & s
    return dp[full]
