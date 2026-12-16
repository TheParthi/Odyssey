from typing import List


def solve(edges: List[List[int]]) -> int:
    n = len(edges)
    kids = [[] for _ in range(n)]
    for i in range(1, n):
        kids[edges[i][0]].append(i)
    order = [0]
    h = 0
    while h < len(order):
        order.extend(kids[order[h]])
        h += 1
    free = [0] * n
    best = [0] * n
    for k in range(n - 1, -1, -1):
        x = order[k]
        for c in kids[x]:
            free[x] += best[c]
        best[x] = free[x]
        for c in kids[x]:
            best[x] = max(best[x], free[x] - best[c] + free[c] + edges[c][1])
    return best[0]
