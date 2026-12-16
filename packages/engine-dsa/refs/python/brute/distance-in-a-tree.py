from typing import List


def solve(n: int, k: int, edges: List[List[int]]) -> int:
    adj: List[List[int]] = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    total = 0
    for src in range(n):
        d = [-1] * n
        d[src] = 0
        queue = [src]
        h = 0
        while h < len(queue):
            x = queue[h]
            h += 1
            if d[x] == k:
                total += 1
            for y in adj[x]:
                if d[y] == -1:
                    d[y] = d[x] + 1
                    queue.append(y)
    return total // 2
