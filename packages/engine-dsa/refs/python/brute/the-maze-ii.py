from typing import List


def solve(maze: List[List[int]], start: List[int], destination: List[int]) -> int:
    rows, cols = len(maze), len(maze[0])
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    dist = [[-1] * cols for _ in range(rows)]
    dist[start[0]][start[1]] = 0
    changed = True
    while changed:
        changed = False
        for i in range(rows):
            for j in range(cols):
                if dist[i][j] == -1:
                    continue
                for dr, dc in dirs:
                    r, c, steps = i, j, 0
                    while 0 <= r + dr < rows and 0 <= c + dc < cols and maze[r + dr][c + dc] == 0:
                        r += dr
                        c += dc
                        steps += 1
                    if dist[r][c] == -1 or dist[i][j] + steps < dist[r][c]:
                        dist[r][c] = dist[i][j] + steps
                        changed = True
    return dist[destination[0]][destination[1]]
