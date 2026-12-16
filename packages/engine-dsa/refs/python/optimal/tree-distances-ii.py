from typing import List


def solve(n: int, edges: List[List[int]]) -> List[int]:
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent = [-1] * n
    depth = [0] * n
    order = [0]
    for x in order:
        for y in adj[x]:
            if y != parent[x]:
                parent[y] = x
                depth[y] = depth[x] + 1
                order.append(y)
    size = [1] * n
    for k in range(n - 1, 0, -1):
        size[parent[order[k]]] += size[order[k]]
    ans = [0] * n
    ans[0] = sum(depth)
    for k in range(1, n):
        v = order[k]
        ans[v] = ans[parent[v]] + n - 2 * size[v]
    return ans
