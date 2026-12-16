import heapq
from typing import List


def solve(maze: List[List[int]], start: List[int], destination: List[int]) -> int:
    rows, cols = len(maze), len(maze[0])
    dist = [[-1] * cols for _ in range(rows)]
    dist[start[0]][start[1]] = 0
    heap = [(0, start[0], start[1])]
    while heap:
        d, y, x = heapq.heappop(heap)
        if d > dist[y][x]:
            continue
        if y == destination[0] and x == destination[1]:
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            r, c, steps = y, x, 0
            while 0 <= r + dr < rows and 0 <= c + dc < cols and maze[r + dr][c + dc] == 0:
                r += dr
                c += dc
                steps += 1
            if dist[r][c] == -1 or d + steps < dist[r][c]:
                dist[r][c] = d + steps
                heapq.heappush(heap, (d + steps, r, c))
    return -1
