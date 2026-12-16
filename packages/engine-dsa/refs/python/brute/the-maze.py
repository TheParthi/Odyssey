from typing import List


def solve(maze: List[List[int]], start: List[int], destination: List[int]) -> bool:
    rows, cols = len(maze), len(maze[0])
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    reach = [[False] * cols for _ in range(rows)]
    reach[start[0]][start[1]] = True
    changed = True
    while changed:
        changed = False
        for i in range(rows):
            for j in range(cols):
                if not reach[i][j]:
                    continue
                for dr, dc in dirs:
                    r, c = i, j
                    while 0 <= r + dr < rows and 0 <= c + dc < cols and maze[r + dr][c + dc] == 0:
                        r += dr
                        c += dc
                    if not reach[r][c]:
                        reach[r][c] = True
                        changed = True
    return reach[destination[0]][destination[1]]
