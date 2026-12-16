from typing import List


def solve(n: int, roads: List[List[int]]) -> int:
    order = sorted(roads, key=lambda r: r[2])
    parent = list(range(n + 1))

    def find(c):
        while parent[c] != c:
            parent[c] = parent[parent[c]]
            c = parent[c]
        return c

    total = 0
    joined = 0
    for a, b, w in order:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            total += w
            joined += 1
    if joined != n - 1:
        return -1
    return total
