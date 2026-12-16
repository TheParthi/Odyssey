from typing import List


def solve(k: int, edges: List[List[int]]) -> int:
    n = len(edges) + 1
    adj = [[] for _ in range(n + 1)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    parent = [0] * (n + 1)
    order = [1]
    i = 0
    while i < len(order):
        c = order[i]
        i += 1
        for w in adj[c]:
            if w != parent[c]:
                parent[w] = c
                order.append(w)
    best = [0]
    chosen = []

    def pick(frm: int) -> None:
        if len(chosen) == k:
            total = 0
            for c in chosen:
                up = parent[c]
                while up != 0:
                    if up not in chosen:
                        total += 1
                    up = parent[up]
            best[0] = max(best[0], total)
            return
        for c in range(frm, n + 1):
            chosen.append(c)
            pick(c + 1)
            chosen.pop()

    pick(1)
    return best[0]
