from typing import List


def solve(arr: List[int], k: int) -> int:
    n = len(arr)
    dp = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        big = 0
        for j in range(i, min(n, i + k)):
            big = max(big, arr[j])
            dp[i] = max(dp[i], big * (j - i + 1) + dp[j + 1])
    return dp[0]
