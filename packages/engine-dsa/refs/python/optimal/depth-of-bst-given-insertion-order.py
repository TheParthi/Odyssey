from typing import List


def solve(order: List[int]) -> int:
    n = len(order)
    left = [v - 1 for v in range(n + 2)]
    right = [v + 1 for v in range(n + 2)]
    below = [0] * (n + 2)
    above = [0] * (n + 2)
    for k in range(n - 1, -1, -1):
        x = order[k]
        below[x] = left[x]
        above[x] = right[x]
        right[left[x]] = right[x]
        left[right[x]] = left[x]
    depth = [0] * (n + 2)
    best = 0
    for x in order:
        depth[x] = max(depth[below[x]], depth[above[x]]) + 1
        best = max(best, depth[x])
    return best
