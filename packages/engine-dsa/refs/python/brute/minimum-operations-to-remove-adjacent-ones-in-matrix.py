from typing import List


def solve(grid: List[List[int]]) -> int:
    ones = [(r, c) for r in range(len(grid)) for c in range(len(grid[0])) if grid[r][c] == 1]
    k = len(ones)
    pairs = []
    for i in range(k):
        for j in range(i + 1, k):
            if abs(ones[i][0] - ones[j][0]) + abs(ones[i][1] - ones[j][1]) == 1:
                pairs.append((i, j))
    best = k
    for mask in range(1 << k):
        size = bin(mask).count('1')
        if size >= best:
            continue
        if all((mask >> x) & 1 or (mask >> y) & 1 for x, y in pairs):
            best = size
    return best
