import math
from typing import List


def solve(n: int, edges: List[List[int]], nums: List[int]) -> int:
    adj = [[] for _ in range(n)]
    for u, w in edges:
        adj[u].append(w)
        adj[w].append(u)
    parent = [-1] * n
    queue = [0]
    h = 0
    while h < len(queue):
        x = queue[h]
        h += 1
        for y in adj[x]:
            if y != parent[x]:
                parent[y] = x
                queue.append(y)
    total = 0
    for v in range(1, n):
        a = parent[v]
        while a != -1:
            p = nums[v] * nums[a]
            r = math.isqrt(p)
            if r * r == p:
                total += 1
            a = parent[a]
    return total
