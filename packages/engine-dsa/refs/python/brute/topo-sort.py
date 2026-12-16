from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> List[int]:
    placed = [False] * n
    order = []
    while len(order) < n:
        blocked = [False] * n
        for a, b in edges:
            if not placed[a]:
                blocked[b] = True
        u = 0
        while placed[u] or blocked[u]:
            u += 1
        placed[u] = True
        order.append(u)
    return order
