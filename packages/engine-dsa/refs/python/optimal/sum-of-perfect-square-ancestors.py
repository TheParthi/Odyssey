import sys
from typing import List


def solve(n: int, edges: List[List[int]], nums: List[int]) -> int:
    sys.setrecursionlimit(10000 + 4 * n)
    adj = [[] for _ in range(n)]
    for u, w in edges:
        adj[u].append(w)
        adj[w].append(u)
    core = []
    for value in nums:
        x, k, f = value, 1, 2
        while f * f <= x:
            while x % (f * f) == 0:
                x //= f * f
            if x % f == 0:
                x //= f
                k *= f
            f += 1
        core.append(k * x)
    count = {}
    total = 0

    def walk(node, frm):
        nonlocal total
        key = core[node]
        total += count.get(key, 0)
        count[key] = count.get(key, 0) + 1
        for nxt in adj[node]:
            if nxt != frm:
                walk(nxt, node)
        count[key] -= 1

    walk(0, -1)
    return total
