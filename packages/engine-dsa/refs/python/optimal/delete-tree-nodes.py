from typing import List


def solve(parent: List[int], value: List[int]) -> int:
    n = len(parent)
    kids = [[] for _ in range(n)]
    for i in range(1, n):
        kids[parent[i]].append(i)
    order = [0]
    h = 0
    while h < len(order):
        order.extend(kids[order[h]])
        h += 1
    total = value[:]
    count = [1] * n
    for x in reversed(order):
        if total[x] == 0:
            count[x] = 0
        if x > 0:
            total[parent[x]] += total[x]
            count[parent[x]] += count[x]
    return count[0]
