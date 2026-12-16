from typing import Any, List, Optional

def solve(n: int, highways: List[List[int]], k: int) -> int:
    adj = [[] for _ in range(n)]
    for a, b, toll in highways:
        adj[a].append((b, toll))
        adj[b].append((a, toll))
    seen = [False] * n
    best = -1

    def dfs(city, left, cost):
        nonlocal best
        if left == 0:
            best = max(best, cost)
            return
        for u, toll in adj[city]:
            if not seen[u]:
                seen[u] = True
                dfs(u, left - 1, cost + toll)
                seen[u] = False

    for s in range(n):
        seen[s] = True
        dfs(s, k, 0)
        seen[s] = False
    return best
