import sys
from typing import List


def solve(n: int, tunnels: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    out = [[] for _ in range(n + 1)]
    back = [[] for _ in range(n + 1)]
    for u, v, w in tunnels:
        out[u].append((v, w))
        back[v].append(u)
    from_start = [False] * (n + 1)
    to_end = [False] * (n + 1)

    def forward(u):
        from_start[u] = True
        for v, _ in out[u]:
            if not from_start[v]:
                forward(v)

    def backward(v):
        to_end[v] = True
        for u in back[v]:
            if not to_end[u]:
                backward(u)

    forward(1)
    backward(n)
    best = None
    unbounded = False
    used = [False] * (n + 1)

    def paths(u, score):
        nonlocal best
        if u == n:
            best = score if best is None else max(best, score)
            return
        used[u] = True
        for v, w in out[u]:
            if not used[v]:
                paths(v, score + w)
        used[u] = False

    def cycles(s, u, score):
        nonlocal unbounded
        used[u] = True
        for v, w in out[u]:
            if v == s and score + w > 0:
                unbounded = True
            if v > s and not used[v]:
                cycles(s, v, score + w)
        used[u] = False

    paths(1, 0)
    for s in range(1, n + 1):
        if from_start[s] and to_end[s]:
            cycles(s, s, 0)
    if unbounded:
        return -1
    return best
