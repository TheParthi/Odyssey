from typing import Any, List, Optional

def solve(heights: List[List[int]]) -> int:
    rows, cols = len(heights), len(heights[0])
    flat = [v for row in heights for v in row]
    lo, hi = 0, max(flat) - min(flat)
    while lo < hi:
        limit = (lo + hi) // 2
        seen = [[False] * cols for _ in range(rows)]
        seen[0][0] = True
        queue = [(0, 0)]
        head = 0
        while head < len(queue):
            r, c = queue[head]
            head += 1
            for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if y < 0 or y >= rows or x < 0 or x >= cols or seen[y][x]:
                    continue
                if abs(heights[y][x] - heights[r][c]) > limit:
                    continue
                seen[y][x] = True
                queue.append((y, x))
        if seen[rows - 1][cols - 1]:
            hi = limit
        else:
            lo = limit + 1
    return lo
