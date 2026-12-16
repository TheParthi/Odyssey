import heapq
from typing import List


def solve(grid: List[List[int]], start: List[int], target: List[int]) -> int:
    R, C = len(grid), len(grid[0])
    INF = float('inf')
    dist = [[INF] * C for _ in range(R)]
    dist[start[0]][start[1]] = 0
    pq = [(0, start[0], start[1])]
    while pq:
        d, r, c = heapq.heappop(pq)
        if r == target[0] and c == target[1]:
            return d
        if d > dist[r][c]:
            continue
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            y, x = r + dr, c + dc
            if y < 0 or y >= R or x < 0 or x >= C or grid[y][x] == 0:
                continue
            if d + grid[y][x] < dist[y][x]:
                dist[y][x] = d + grid[y][x]
                heapq.heappush(pq, (dist[y][x], y, x))
    return -1
