from typing import List


def solve(colors: List[int]) -> int:
    n = len(colors)
    first = [-1] * (n + 1)
    last = [-1] * (n + 1)
    for i, c in enumerate(colors):
        if first[c] == -1:
            first[c] = i
        last[c] = i
    best = 0
    for c in range(1, n + 1):
        if first[c] == -1:
            continue
        for i in range(first[c], last[c] + 1):
            if colors[i] == 0:
                return -1
        depth = 0
        for d in range(1, n + 1):
            if first[d] == -1:
                continue
            if first[d] < first[c] <= last[d] and last[d] < last[c]:
                return -1
            if first[d] <= first[c] and last[c] <= last[d]:
                depth += 1
        best = max(best, depth)
    return best
