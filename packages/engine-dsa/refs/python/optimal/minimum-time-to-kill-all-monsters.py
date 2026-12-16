from typing import List


def solve(power: List[int]) -> int:
    n = len(power)
    full = 1 << n
    dp = [-1] * full
    dp[0] = 0
    for mask in range(1, full):
        gain = bin(mask).count('1')
        for i in range(n):
            if (mask >> i) & 1:
                cand = dp[mask ^ (1 << i)] + (power[i] + gain - 1) // gain
                if dp[mask] == -1 or cand < dp[mask]:
                    dp[mask] = cand
    return dp[full - 1]
