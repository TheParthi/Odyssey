from typing import List


class _Node:
    def __init__(self, val):
        self.val = val
        self.neighbors = []


def solve(n: int, edges: List[List[int]]) -> List[List[int]]:
    if n == 0:
        return []
    nodes = [_Node(v) for v in range(n)]
    for a, b in edges:
        nodes[a].neighbors.append(nodes[b])
        nodes[b].neighbors.append(nodes[a])
    originals = [nodes[0]]
    i = 0
    while i < len(originals):
        cur = originals[i]
        for nxt in cur.neighbors:
            if not any(o is nxt for o in originals):
                originals.append(nxt)
        i += 1
    copies = [_Node(cur.val) for cur in originals]
    for i, cur in enumerate(originals):
        for nxt in cur.neighbors:
            j = 0
            while originals[j] is not nxt:
                j += 1
            copies[i].neighbors.append(copies[j])
    out = {}
    for cur in copies:
        out[cur.val] = [x.val for x in cur.neighbors]
    return [out.get(v, []) for v in range(max(out) + 1)]
