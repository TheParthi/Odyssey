from typing import List


def solve(grid: List[List[int]]) -> int:
    cols = len(grid[0])
    prev = list(grid[0])
    inf = float('inf')
    for r in range(1, len(grid)):
        cur = [0] * cols
        for c in range(cols):
            left = prev[c - 1] if c > 0 else inf
            right = prev[c + 1] if c < cols - 1 else inf
            cur[c] = grid[r][c] + min(left, prev[c], right)
        prev = cur
    return min(prev)
