import sys
from typing import List


def solve(n: int, edges: List[List[int]], values: List[int]) -> int:
    sys.setrecursionlimit(10000)
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    total = [0] * n
    kids = [[0, 0]]

    def tot(u, p):
        total[u] = values[u]
        for v in adj[u]:
            if v != p:
                total[u] += tot(v, u)
        return total[u]

    def insert(x):
        node = 0
        for b in range(9, -1, -1):
            bit = (x >> b) & 1
            if kids[node][bit] == 0:
                kids[node][bit] = len(kids)
                kids.append([0, 0])
            node = kids[node][bit]

    def query(x):
        if len(kids) == 1:
            return 0
        node = 0
        res = 0
        for b in range(9, -1, -1):
            bit = (x >> b) & 1
            if kids[node][1 - bit] != 0:
                res |= 1 << b
                node = kids[node][1 - bit]
            else:
                node = kids[node][bit]
        return res

    best = 0

    def walk(u, p):
        nonlocal best
        best = max(best, query(total[u]))
        for v in adj[u]:
            if v != p:
                walk(v, u)
        insert(total[u])

    tot(0, -1)
    walk(0, -1)
    return best
