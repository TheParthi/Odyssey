from typing import List


def solve(m: int, a: List[int], edges: List[List[int]]) -> int:
    n = len(a)
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    count = 0
    stack = [(0, -1, a[0])]
    while stack:
        u, frm, run = stack.pop()
        if run > m:
            continue
        if u != 0 and len(adj[u]) == 1:
            count += 1
        for v in adj[u]:
            if v != frm:
                stack.append((v, u, run + 1 if a[v] == 1 else 0))
    return count
