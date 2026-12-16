from typing import Any, List, Optional

def solve(grid: List[List[int]], source: List[int], destination: List[int]) -> int:
    rows, cols = len(grid), len(grid[0])
    dist = [[-1] * cols for _ in range(rows)]
    sr, sc = source
    dr, dc = destination
    dist[sr][sc] = 0
    queue = [(sr, sc)]
    head = 0
    while head < len(queue):
        r, c = queue[head]
        head += 1
        if r == dr and c == dc:
            return dist[r][c]
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if y < 0 or y >= rows or x < 0 or x >= cols:
                continue
            if grid[y][x] == 0 or dist[y][x] != -1:
                continue
            dist[y][x] = dist[r][c] + 1
            queue.append((y, x))
    return -1
