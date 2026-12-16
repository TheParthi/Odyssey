from collections import deque
from typing import List


def solve(grid: List[str]) -> int:
    R, C = len(grid), len(grid[0])

    def reach(sr: int, sc: int) -> int:
        dist = [[-1] * C for _ in range(R)]
        dist[sr][sc] = 0
        q = deque([(sr, sc)])
        while q:
            r, c = q.popleft()
            if grid[r][c] == 'E':
                return dist[r][c]
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] != 'T' and dist[nr][nc] == -1:
                    dist[nr][nc] = dist[r][c] + 1
                    q.append((nr, nc))
        return -1

    you = -1
    battles = 0
    for i in range(R):
        for j in range(C):
            if grid[i][j] == 'S':
                you = reach(i, j)
    for i in range(R):
        for j in range(C):
            ch = grid[i][j]
            if '1' <= ch <= '9':
                them = reach(i, j)
                if them != -1 and them <= you:
                    battles += int(ch)
    return battles
