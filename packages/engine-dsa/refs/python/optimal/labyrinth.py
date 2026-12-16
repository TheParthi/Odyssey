from typing import Any, List, Optional
from collections import deque
import heapq

def solve(grid: List[str]) -> str:
    rows, cols = len(grid), len(grid[0])
    moves = [(1, 0, 'D'), (0, -1, 'L'), (0, 1, 'R'), (-1, 0, 'U')]
    came = [[''] * cols for _ in range(rows)]
    start = goal = None
    for i, line in enumerate(grid):
        for j, ch in enumerate(line):
            if ch == 'A' and start is None:
                start = (i, j)
            if ch == 'B' and goal is None:
                goal = (i, j)
    came[start[0]][start[1]] = 'S'
    q = deque([start])
    while q:
        r, c = q.popleft()
        for dr, dc, letter in moves:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] != '#' and came[nr][nc] == '':
                came[nr][nc] = letter
                q.append((nr, nc))
    if came[goal[0]][goal[1]] == '':
        return ''
    delta = {letter: (dr, dc) for dr, dc, letter in moves}
    steps = []
    y, x = goal
    while came[y][x] != 'S':
        letter = came[y][x]
        steps.append(letter)
        y -= delta[letter][0]
        x -= delta[letter][1]
    return ''.join(reversed(steps))
