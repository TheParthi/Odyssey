from typing import Any, List, Optional

def solve(root: int, left: List[int], right: List[int]) -> str:
    n = len(left)
    full = True
    for u in range(n):
        if (left[u] == -1) != (right[u] == -1):
            full = False
    depth = [0] * n
    order = [] if n == 0 else [root]
    h = 0
    while h < len(order):
        u = order[h]
        if left[u] != -1:
            depth[left[u]] = depth[u] + 1
            order.append(left[u])
        if right[u] != -1:
            depth[right[u]] = depth[u] + 1
            order.append(right[u])
        h += 1
    same_depth = True
    for u in range(n):
        if left[u] == -1 and right[u] == -1 and depth[u] != depth[order[n - 1]]:
            same_depth = False
    gap = False
    complete = True
    for h in range(n):
        u = order[h]
        for c in (left[u], right[u]):
            if c == -1:
                gap = True
            elif gap:
                complete = False
    perfect = full and same_depth
    return " ".join("YES" if ok else "NO" for ok in (full, complete, perfect))
