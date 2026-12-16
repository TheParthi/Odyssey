from typing import List


def solve(n: int, edges: List[List[int]]) -> int:
    up = [set() for _ in range(n)]
    for u, v in edges:
        up[min(u, v)].add(max(u, v))
    count = 0
    for u in range(n):
        for v in up[u]:
            for w in up[v]:
                if w in up[u]:
                    count += 1
    return count
