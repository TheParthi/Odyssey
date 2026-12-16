from typing import List


def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    deg = [len(a) for a in adj]
    queue = [u for u in range(n) if deg[u] == 1]
    h = 0
    while h < len(queue):
        u = queue[h]
        h += 1
        for v in adj[u]:
            deg[v] -= 1
            if deg[v] == 1:
                queue.append(v)
    dist = [0 if d >= 2 else -1 for d in deg]
    wave = [u for u in range(n) if dist[u] == 0]
    h = 0
    while h < len(wave):
        u = wave[h]
        h += 1
        for v in adj[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                wave.append(v)
    return dist
