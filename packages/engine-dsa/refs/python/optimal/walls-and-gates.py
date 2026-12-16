from collections import deque
from typing import List


def solve(rooms: List[List[int]]) -> List[List[int]]:
    rows, cols = len(rooms), len(rooms[0])
    q = deque((i, j) for i in range(rows) for j in range(cols) if rooms[i][j] == 0)
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if nr < 0 or nr >= rows or nc < 0 or nc >= cols or rooms[nr][nc] != 99:
                continue
            rooms[nr][nc] = rooms[r][c] + 1
            q.append((nr, nc))
    return rooms
