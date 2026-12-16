from typing import List


def solve(n: int, edges: List[Edge], s: str, queries: List[Query]) -> List[bool]:
    adj = [[] for _ in range(n)]
    for e in edges:
        adj[e.u].append(e.v)
        adj[e.v].append(e.u)
    parent = [-1] * n
    depth = [0] * n
    order = [0]
    i = 0
    while i < len(order):
        x = order[i]
        i += 1
        for nxt in adj[x]:
            if nxt == parent[x]:
                continue
            parent[nxt] = x
            depth[nxt] = depth[x] + 1
            order.append(nxt)
    letters = list(s)
    answers = []
    for q in queries:
        if q.kind == 'update':
            letters[q.u] = q.c
            continue
        x, y = q.u, q.v
        path = []
        while x != y:
            if depth[x] >= depth[y]:
                path.append(letters[x])
                x = parent[x]
            else:
                path.append(letters[y])
                y = parent[y]
        path.append(letters[x])
        odd = set()
        for ch in path:
            if ch in odd:
                odd.remove(ch)
            else:
                odd.add(ch)
        answers.append(len(odd) <= 1)
    return answers
