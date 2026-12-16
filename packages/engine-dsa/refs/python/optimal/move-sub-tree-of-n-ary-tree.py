from collections import deque
from typing import List, Optional


def solve(tree: List[Optional[int]], p: int, q: int) -> List[Optional[int]]:
    kids = {}
    parent = {tree[0]: None}
    queue = deque([tree[0]])
    i = 2
    while queue:
        x = queue.popleft()
        kids[x] = []
        while i < len(tree) and tree[i] is not None:
            kids[x].append(tree[i])
            parent[tree[i]] = x
            queue.append(tree[i])
            i += 1
        i += 1
    root = tree[0]
    under = False
    up = q
    while up is not None and not under:
        under = up == p
        up = parent[up]
    pp = parent[p]
    if pp != q and under:
        qp = parent[q]
        kids[qp].remove(q)
        if pp is None:
            root = q
        else:
            kids[pp][kids[pp].index(p)] = q
        kids[q].append(p)
    elif pp != q:
        kids[pp].remove(p)
        kids[q].append(p)
    out = [root, None]
    queue.append(root)
    while queue:
        x = queue.popleft()
        for c in kids[x]:
            out.append(c)
            queue.append(c)
        out.append(None)
    while out[-1] is None:
        out.pop()
    return out
