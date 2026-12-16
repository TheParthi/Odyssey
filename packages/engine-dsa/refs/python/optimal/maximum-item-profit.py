from typing import List


def solve(n: int, c0: int, d0: int, specials: List[List[int]]) -> int:
    dp = [(j // c0) * d0 for j in range(n + 1)]
    for a, b, c, d in specials:
        most = a // b
        for j in range(n, -1, -1):
            k = 1
            while k <= most and k * c <= j:
                v = dp[j - k * c] + k * d
                if v > dp[j]:
                    dp[j] = v
                k += 1
    return dp[n]
