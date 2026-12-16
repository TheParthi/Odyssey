from collections import deque
from typing import List


def solve(grid: List[str]) -> int:
    R, C = len(grid), len(grid[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    for i in range(R):
        for j in range(C):
            if grid[i][j] == 'E':
                dist[i][j] = 0
                q.append((i, j))
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != 'T' and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    you = -1
    for i in range(R):
        for j in range(C):
            if grid[i][j] == 'S':
                you = dist[i][j]
    battles = 0
    for i in range(R):
        for j in range(C):
            ch = grid[i][j]
            if '1' <= ch <= '9' and dist[i][j] != -1 and dist[i][j] <= you:
                battles += int(ch)
    return battles
