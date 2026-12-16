import sys
from typing import List


def solve(n: int, flights: List[List[int]]) -> List[int]:
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(n + 1)]
    back = [[] for _ in range(n + 1)]
    for u, v in flights:
        adj[u].append(v)
        back[v].append(u)
    tin = [0] * (n + 1)
    low = [0] * (n + 1)
    comp = [0] * (n + 1)
    stack = []
    timer = [0]

    def dfs(u: int) -> None:
        timer[0] += 1
        tin[u] = low[u] = timer[0]
        stack.append(u)
        for v in adj[u]:
            if tin[v] == 0:
                dfs(v)
                low[u] = min(low[u], low[v])
            elif comp[v] == 0:
                low[u] = min(low[u], tin[v])
        if low[u] == tin[u]:
            x = 0
            while x != u:
                x = stack.pop()
                comp[x] = u

    for s in range(1, n + 1):
        if tin[s] == 0:
            dfs(s)
    e = next((i for i, (u, v) in enumerate(flights) if comp[u] == comp[v]), -1)
    if e == -1:
        return []
    a, b = flights[e]
    dist = [-1] * (n + 1)
    dist[a] = 0
    queue = [a]
    for x in queue:
        for w in back[x]:
            if dist[w] == -1:
                dist[w] = dist[x] + 1
                queue.append(w)
    trip = [a, b]
    cur = b
    while cur != a:
        cur = min(w for w in adj[cur] if dist[w] == dist[cur] - 1)
        trip.append(cur)
    return trip
