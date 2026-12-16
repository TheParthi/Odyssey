import sys
from collections import deque
from typing import List


class _Node:
    def __init__(self, val):
        self.val = val
        self.neighbors = []


def solve(n: int, edges: List[List[int]]) -> List[List[int]]:
    sys.setrecursionlimit(10000)
    if n == 0:
        return []
    nodes = [_Node(v) for v in range(n)]
    for a, b in edges:
        nodes[a].neighbors.append(nodes[b])
        nodes[b].neighbors.append(nodes[a])
    copies = {}

    def clone(node):
        if node.val in copies:
            return copies[node.val]
        c = _Node(node.val)
        copies[node.val] = c
        for nb in node.neighbors:
            c.neighbors.append(clone(nb))
        return c

    root = clone(nodes[0])
    out = {}
    seen = {root.val}
    q = deque([root])
    while q:
        cur = q.popleft()
        out[cur.val] = [x.val for x in cur.neighbors]
        for x in cur.neighbors:
            if x.val not in seen:
                seen.add(x.val)
                q.append(x)
    return [out.get(v, []) for v in range(max(out) + 1)]
