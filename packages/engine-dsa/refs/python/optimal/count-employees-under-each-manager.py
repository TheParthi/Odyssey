from typing import List


def solve(n: int, manager: List[int]) -> List[int]:
    kids = [[] for _ in range(n + 1)]
    for v in range(2, n + 1):
        kids[manager[v - 2]].append(v)
    order = [1]
    k = 0
    while k < len(order):
        order.extend(kids[order[k]])
        k += 1
    sub = [0] * (n + 1)
    for k in range(len(order) - 1, 0, -1):
        v = order[k]
        sub[manager[v - 2]] += sub[v] + 1
    return sub[1:]
