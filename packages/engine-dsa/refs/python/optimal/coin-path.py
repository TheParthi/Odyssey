from typing import List


def solve(coins: List[int], maxJump: int) -> List[int]:
    n = len(coins)
    INF = float('inf')
    dp = [INF] * n
    nxt = [-1] * n
    if coins[n - 1] != -1:
        dp[n - 1] = coins[n - 1]
    for i in range(n - 2, -1, -1):
        if coins[i] == -1:
            continue
        for j in range(i + 1, min(n - 1, i + maxJump) + 1):
            if dp[j] + coins[i] < dp[i]:
                dp[i] = dp[j] + coins[i]
                nxt[i] = j
    path = []
    if dp[0] == INF:
        return path
    i = 0
    while i != -1:
        path.append(i + 1)
        i = nxt[i]
    return path
