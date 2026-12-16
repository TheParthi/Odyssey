from typing import List


def solve(n: int, connections: List[List[int]]) -> int:
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    total = used = 0
    if n == 1:
        return 0
    for a, b, c in sorted(connections, key=lambda e: e[2]):
        ra, rb = find(a), find(b)
        if ra == rb:
            continue
        parent[ra] = rb
        total += c
        used += 1
        if used == n - 1:
            break
    return total if used == n - 1 else -1
