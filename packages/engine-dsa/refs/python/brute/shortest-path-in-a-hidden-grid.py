from typing import List


def solve(grid: List[List[str]]) -> int:
    dist = [[0 if ch == 'S' else -1 for ch in row] for row in grid]
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    rows = len(grid)
    changed = True
    while changed:
        changed = False
        for r in range(rows):
            for c in range(len(grid[r])):
                if dist[r][c] == -1:
                    continue
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < rows and 0 <= nc < len(grid[nr]) and grid[nr][nc] != '#' and (dist[nr][nc] == -1 or dist[nr][nc] > dist[r][c] + 1):
                        dist[nr][nc] = dist[r][c] + 1
                        changed = True
    answer = -1
    for r in range(rows):
        for c in range(len(grid[r])):
            if grid[r][c] == 'T':
                answer = dist[r][c]
    return answer
