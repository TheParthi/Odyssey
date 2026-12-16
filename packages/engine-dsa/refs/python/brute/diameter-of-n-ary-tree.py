from typing import Any, List, Optional


def solve(children: List[List[int]]) -> int:
    def height(v):
        most = 0
        for c in children[v]:
            most = max(most, height(c) + 1)
        return most

    best = 0
    for u in range(len(children)):
        top1 = 0
        top2 = 0
        for c in children[u]:
            h = height(c) + 1
            if h > top1:
                top2 = top1
                top1 = h
            elif h > top2:
                top2 = h
        best = max(best, top1 + top2)
    return best
