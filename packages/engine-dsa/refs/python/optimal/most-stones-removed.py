from typing import Any, List, Optional

def solve(stones: List[List[int]]) -> int:
    parent = {}

    def find(x):
        parent.setdefault(x, x)
        root = x
        while parent[root] != root:
            root = parent[root]
        while parent[x] != root:
            parent[x], x = root, parent[x]
        return root

    for r, c in stones:
        a, b = find(('r', r)), find(('c', c))
        if a != b:
            parent[a] = b
    groups = sum(1 for key, p in parent.items() if key == p)
    return len(stones) - groups
