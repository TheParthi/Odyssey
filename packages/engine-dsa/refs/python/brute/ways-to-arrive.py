from typing import Any, List, Optional

def solve(n: int, roads: List[List[int]]) -> int:
    adj = [[] for _ in range(n)]
    for u, v, t in roads:
        adj[u].append((v, t))
        adj[v].append((u, t))
    on_path = [False] * n
    best = float('inf')
    ways = 0

    def walk(node, time):
        nonlocal best, ways
        if node == n - 1:
            if time < best:
                best = time
                ways = 0
            if time == best:
                ways += 1
            return
        on_path[node] = True
        for nxt, t in adj[node]:
            if not on_path[nxt]:
                walk(nxt, time + t)
        on_path[node] = False

    walk(0, 0)
    return ways % 1000000007
