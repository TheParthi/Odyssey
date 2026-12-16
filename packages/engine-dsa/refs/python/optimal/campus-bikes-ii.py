from typing import List


def solve(workers: List[List[int]], bikes: List[List[int]]) -> int:
    n, m = len(workers), len(bikes)
    INF = float('inf')
    dp = [INF] * (1 << m)
    dp[0] = 0
    best = INF
    for mask in range(1 << m):
        if dp[mask] == INF:
            continue
        i = bin(mask).count('1')
        if i == n:
            best = min(best, dp[mask])
            continue
        for j in range(m):
            if not mask & (1 << j):
                d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1])
                if dp[mask] + d < dp[mask | (1 << j)]:
                    dp[mask | (1 << j)] = dp[mask] + d
    return best
