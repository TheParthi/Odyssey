from typing import List


def solve(children: List[List[int]]) -> int:
    order = [0]
    h = 0
    while h < len(order):
        order.extend(children[order[h]])
        h += 1
    height = [0] * len(children)
    best = 0
    for v in reversed(order):
        t1 = t2 = 0
        for c in children[v]:
            x = height[c] + 1
            if x > t1:
                t1, t2 = x, t1
            elif x > t2:
                t2 = x
        height[v] = t1
        best = max(best, t1 + t2)
    return best
