from typing import List


def solve(grid: List[List[int]], start: List[int], target: List[int]) -> int:
    R, C = len(grid), len(grid[0])
    INF = float('inf')
    cost = [[INF] * C for _ in range(R)]
    cost[start[0]][start[1]] = 0
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    changed = True
    while changed:
        changed = False
        for r in range(R):
            for c in range(C):
                if cost[r][c] == INF:
                    continue
                for dr, dc in dirs:
                    y, x = r + dr, c + dc
                    if 0 <= y < R and 0 <= x < C and grid[y][x] > 0 and cost[r][c] + grid[y][x] < cost[y][x]:
                        cost[y][x] = cost[r][c] + grid[y][x]
                        changed = True
    t = cost[target[0]][target[1]]
    return -1 if t == INF else t
