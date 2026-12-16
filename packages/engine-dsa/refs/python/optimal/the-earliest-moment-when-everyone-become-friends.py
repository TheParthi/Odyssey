from typing import List


def solve(n: int, logs: List[List[int]]) -> int:
    order = sorted(logs, key=lambda l: l[0])
    parent = list(range(n))
    groups = n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for t, a, b in order:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            groups -= 1
        if groups == 1:
            return t
    return -1
