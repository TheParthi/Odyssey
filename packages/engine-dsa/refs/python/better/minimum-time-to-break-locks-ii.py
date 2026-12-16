from typing import List


def solve(strength: List[int]) -> int:
    n = len(strength)
    INF = float('inf')
    dp = [INF] * (1 << n)
    dp[0] = 0
    for mask in range(1 << n):
        if dp[mask] == INF:
            continue
        placed = bin(mask).count('1')
        for i in range(n):
            if not (mask >> i) & 1:
                cand = dp[mask] + (strength[i] + placed) // (placed + 1)
                nm = mask | (1 << i)
                if cand < dp[nm]:
                    dp[nm] = cand
    return dp[(1 << n) - 1]
