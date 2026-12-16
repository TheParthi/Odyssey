from typing import Any, List, Optional

def solve(heights: List[List[int]]) -> int:
    rows, cols = len(heights), len(heights[0])
    total = rows * cols
    INF = float('inf')
    effort = [INF] * total
    done = [False] * total
    effort[0] = 0
    while True:
        best = -1
        for i in range(total):
            if not done[i] and (best == -1 or effort[i] < effort[best]):
                best = i
        r, c = divmod(best, cols)
        if best == total - 1:
            return effort[best]
        done[best] = True
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if y < 0 or y >= rows or x < 0 or x >= cols or done[y * cols + x]:
                continue
            e = max(effort[best], abs(heights[y][x] - heights[r][c]))
            if e < effort[y * cols + x]:
                effort[y * cols + x] = e
