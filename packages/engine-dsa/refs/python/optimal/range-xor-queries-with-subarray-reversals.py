import sys
from typing import List

sys.setrecursionlimit(20000)


def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    n = len(nums)
    val = [0] + list(nums)
    pri = [-1] + [(t * 37 + 11) % 101 for t in range(1, n + 1)]
    lc = [0] * (n + 1)
    rc = [0] * (n + 1)
    size = [0] + [1] * n
    agg = val[:]
    flip = [0] * (n + 1)

    def pull(t):
        size[t] = size[lc[t]] + size[rc[t]] + 1
        agg[t] = agg[lc[t]] ^ val[t] ^ agg[rc[t]]

    def push(t):
        if flip[t] == 1:
            lc[t], rc[t] = rc[t], lc[t]
            flip[lc[t]] ^= 1
            flip[rc[t]] ^= 1
            flip[t] = 0

    def split(t, k):
        if t == 0:
            return 0, 0
        push(t)
        if size[lc[t]] >= k:
            a, b = split(lc[t], k)
            lc[t] = b
            pull(t)
            return a, t
        a, b = split(rc[t], k - size[lc[t]] - 1)
        rc[t] = a
        pull(t)
        return t, b

    def merge(a, b):
        if a == 0 or b == 0:
            return a + b
        if pri[a] > pri[b]:
            push(a)
            rc[a] = merge(rc[a], b)
            pull(a)
            return a
        push(b)
        lc[b] = merge(a, lc[b])
        pull(b)
        return b

    root = 0
    for i in range(1, n + 1):
        root = merge(root, i)
    out = []
    for typ, x, y in queries:
        last = x if typ == 1 else y
        p0, p1 = split(root, x)
        mid, r1 = split(p1, last - x + 1)
        if typ == 1:
            val[mid] = y
            pull(mid)
        elif typ == 2:
            out.append(agg[mid])
        else:
            flip[mid] ^= 1
        root = merge(p0, merge(mid, r1))
    return out
