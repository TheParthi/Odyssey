from typing import List


def solve(n: int, roads: List[List[int]], names: List[str], target: List[str]) -> List[int]:
    m = len(target)
    adj = [[] for _ in range(n)]
    for a, b in roads:
        adj[a].append(b)
        adj[b].append(a)
    adjset = [set(x) for x in adj]
    dp = [[0] * n for _ in range(m)]
    for v in range(n):
        dp[m - 1][v] = 0 if names[v] == target[m - 1] else 1
    for i in range(m - 2, -1, -1):
        for v in range(n):
            rest = m
            for u in adj[v]:
                rest = min(rest, dp[i + 1][u])
            dp[i][v] = (0 if names[v] == target[i] else 1) + rest
    need, start = m + 1, 0
    for v in range(n):
        if dp[0][v] < need:
            need, start = dp[0][v], v
    path = [start]
    for i in range(1, m):
        v = path[-1]
        need = dp[i - 1][v] - (0 if names[v] == target[i - 1] else 1)
        u = 0
        while u < n and not (u in adjset[v] and dp[i][u] == need):
            u += 1
        path.append(u)
    return path
