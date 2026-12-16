from typing import List


def solve(n: int, m: int, arr: List[int]) -> int:
    MOD = 1000000007
    dp = [0] * (m + 2)
    for v in range(1, m + 1):
        if arr[0] == 0 or arr[0] == v:
            dp[v] = 1
    for i in range(1, n):
        nxt = [0] * (m + 2)
        for v in range(1, m + 1):
            if arr[i] != 0 and arr[i] != v:
                continue
            nxt[v] = (dp[v - 1] + dp[v] + dp[v + 1]) % MOD
        dp = nxt
    return sum(dp[1:m + 1]) % MOD
