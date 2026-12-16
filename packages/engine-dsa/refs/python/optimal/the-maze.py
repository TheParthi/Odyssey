from collections import deque
from typing import List


def solve(maze: List[List[int]], start: List[int], destination: List[int]) -> bool:
    rows, cols = len(maze), len(maze[0])
    seen = [[False] * cols for _ in range(rows)]
    seen[start[0]][start[1]] = True
    q = deque([(start[0], start[1])])
    while q:
        cr, cc = q.popleft()
        if cr == destination[0] and cc == destination[1]:
            return True
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            r, c = cr, cc
            while 0 <= r + dr < rows and 0 <= c + dc < cols and maze[r + dr][c + dc] == 0:
                r += dr
                c += dc
            if not seen[r][c]:
                seen[r][c] = True
                q.append((r, c))
    return False
