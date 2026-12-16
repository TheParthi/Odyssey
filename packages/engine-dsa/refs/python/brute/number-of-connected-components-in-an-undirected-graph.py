from typing import List


def solve(n: int, edges: List[List[int]]) -> int:
    label = list(range(n))
    changed = True
    while changed:
        changed = False
        for u, v in edges:
            if label[u] != label[v]:
                label[u] = min(label[u], label[v])
                label[v] = label[u]
                changed = True
    return len(set(label))
