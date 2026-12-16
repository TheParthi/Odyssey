from typing import List


def solve(flights: List[List[int]], days: List[List[int]]) -> int:
    n, k = len(flights), len(days[0])
    dp = [0] * n
    for week in range(k - 1, -1, -1):
        cur = [0] * n
        for city in range(n):
            for nxt in range(n):
                if nxt == city or flights[city][nxt] == 1:
                    cur[city] = max(cur[city], days[nxt][week] + dp[nxt])
        dp = cur
    return dp[0]
