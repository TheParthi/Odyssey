import sys
from typing import List


def solve(pairs: List[List[int]]) -> List[List[int]]:
    sys.setrecursionlimit(10000)
    out = {}
    bal = {}
    for a, b in pairs:
        out.setdefault(a, []).append(b)
        bal[a] = bal.get(a, 0) + 1
        bal[b] = bal.get(b, 0) - 1
    for l in out.values():
        l.sort(reverse=True)
    start = min(out)
    for node, d in bal.items():
        if d == 1:
            start = node
    route = []

    def visit(node):
        nxt = out.get(node, [])
        while nxt:
            to = nxt.pop()
            visit(to)
            route.append([node, to])

    visit(start)
    route.reverse()
    return route
