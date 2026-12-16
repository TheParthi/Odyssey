from typing import Any, List, Optional

def solve(values: List[int]) -> List[int]:
    n = len(values)
    if n == 0:
        return []
    nxt = [i + 1 if i + 1 < n else None for i in range(n)]
    nodes = []
    p = 0
    while p is not None:
        nodes.append(p)
        p = nxt[p]
    i, j = 0, len(nodes) - 1
    while i < j:
        nxt[nodes[i]] = nodes[j]
        i += 1
        if i == j:
            break
        nxt[nodes[j]] = nodes[i]
        j -= 1
    nxt[nodes[i]] = None
    out = []
    q = 0
    while q is not None:
        out.append(values[q])
        q = nxt[q]
    return out
