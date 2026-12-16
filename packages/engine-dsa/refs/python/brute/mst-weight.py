from typing import Any, List, Optional

def solve(n: int, edges: List[List[int]]) -> int:
    m = len(edges)
    best = float('inf')
    for mask in range(1 << m):
        if bin(mask).count('1') != n - 1:
            continue
        label = list(range(n))
        weight = 0
        for i in range(m):
            if not (mask >> i) & 1:
                continue
            u, v, w = edges[i]
            lu, lv = label[u], label[v]
            if lu == lv:
                weight = float('inf')
                break
            for x in range(n):
                if label[x] == lv:
                    label[x] = lu
            weight += w
        if weight < best:
            best = weight
    return best
