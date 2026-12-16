from typing import List


def solve(rooms: List[int], groups: List[int]) -> List[int]:
    n, size = len(rooms), 1
    while size < n:
        size *= 2
    tree = [0] * (2 * size)
    tree[size:size + n] = rooms
    for v in range(size - 1, 0, -1):
        tree[v] = max(tree[2 * v], tree[2 * v + 1])
    out = []
    for g in groups:
        if tree[1] < g:
            out.append(0)
            continue
        v = 1
        while v < size:
            v = 2 * v if tree[2 * v] >= g else 2 * v + 1
        out.append(v - size + 1)
        tree[v] -= g
        v >>= 1
        while v >= 1:
            tree[v] = max(tree[2 * v], tree[2 * v + 1])
            v >>= 1
    return out
