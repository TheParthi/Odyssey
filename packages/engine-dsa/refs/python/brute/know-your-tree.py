from typing import Any, List, Optional

def solve(children: List[List[int]]) -> List[List[str]]:
    n = len(children)

    def parent_of(x):
        for u in range(n):
            if children[u][0] == x or children[u][1] == x:
                return u
        return -1

    rows = []
    for v in range(n):
        parent = parent_of(v)
        depth = 0
        up = parent
        while up != -1:
            depth += 1
            up = parent_of(up)
        kind = "LEAF"
        if parent == -1:
            kind = "ROOT"
        elif children[v][0] != -1 or children[v][1] != -1:
            kind = "INTERNAL"
        rows.append([str(v), str(parent), str(depth), kind])
    return rows
