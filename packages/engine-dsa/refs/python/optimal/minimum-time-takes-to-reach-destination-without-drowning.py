from collections import deque
from typing import List


def solve(land: List[List[str]]) -> int:
    rows, cols = len(land), len(land[0])
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    NEVER = 10 ** 9
    flood = [[0 if ch == '*' else NEVER for ch in line] for line in land]
    q = deque((i, j) for i in range(rows) for j in range(cols) if land[i][j] == '*')
    while q:
        r, c = q.popleft()
        for dr, dc in dirs:
            y, x = r + dr, c + dc
            if 0 <= y < rows and 0 <= x < cols and flood[y][x] == NEVER and land[y][x] in ('.', 'S'):
                flood[y][x] = flood[r][c] + 1
                q.append((y, x))
    time = [[-1] * cols for _ in range(rows)]
    start = next((i, j) for i in range(rows) for j in range(cols) if land[i][j] == 'S')
    time[start[0]][start[1]] = 0
    q = deque([start])
    while q:
        r, c = q.popleft()
        if land[r][c] == 'D':
            return time[r][c]
        for dr, dc in dirs:
            y, x = r + dr, c + dc
            if y < 0 or y >= rows or x < 0 or x >= cols or time[y][x] != -1:
                continue
            if land[y][x] == 'D' or (land[y][x] == '.' and flood[y][x] > time[r][c] + 1):
                time[y][x] = time[r][c] + 1
                q.append((y, x))
    return -1
