from typing import List


def solve(n: int, wells: List[int], pipes: List[List[int]]) -> int:
    edges = [[0, i + 1, w] for i, w in enumerate(wells)] + [list(p) for p in pipes]
    edges.sort(key=lambda e: e[2])
    parent = list(range(n + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = used = 0
    for a, b, c in edges:
        ra, rb = find(a), find(b)
        if ra == rb:
            continue
        parent[ra] = rb
        total += c
        used += 1
        if used == n:
            break
    return total
