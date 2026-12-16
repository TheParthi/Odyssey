from typing import Any, List, Optional

def solve(root: Optional[TreeNode]) -> int:
    nodes = []
    parent = []
    if root is not None:
        nodes.append(root)
        parent.append(-1)
    i = 0
    while i < len(nodes):
        t = nodes[i]
        if t.left is not None:
            nodes.append(t.left)
            parent.append(i)
        if t.right is not None:
            nodes.append(t.right)
            parent.append(i)
        i += 1
    n = len(nodes)
    best = n
    for mask in range(1 << n):
        cams = bin(mask).count('1')
        if cams >= best:
            continue
        ok = True
        for v in range(n):
            p = parent[v]
            watched = (mask >> v) & 1 == 1 or (p >= 0 and (mask >> p) & 1 == 1) or any(parent[c] == v and (mask >> c) & 1 for c in range(n))
            if not watched:
                ok = False
                break
        if ok:
            best = cams
    return best
