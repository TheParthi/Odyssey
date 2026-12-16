from typing import List


def solve(n: int, highways: List[List[int]], k: int) -> int:
    if k >= n:
        return -1
    adj = [[] for _ in range(n)]
    for a, b, toll in highways:
        adj[a].append((b, toll))
        adj[b].append((a, toll))
    dp = [[-1] * n for _ in range(1 << n)]
    for v in range(n):
        dp[1 << v][v] = 0
    best = -1
    for mask in range(1, 1 << n):
        used = bin(mask).count('1') - 1
        if used > k:
            continue
        row = dp[mask]
        for v in range(n):
            cur = row[v]
            if cur < 0:
                continue
            if used == k:
                if cur > best:
                    best = cur
                continue
            for u, toll in adj[v]:
                if (mask >> u) & 1:
                    continue
                nxt = mask | (1 << u)
                if cur + toll > dp[nxt][u]:
                    dp[nxt][u] = cur + toll
    return best
