from typing import Any, List, Optional
from collections import deque
import heapq

def solve(grid: List[str], r: int, c: int, maxLeft: int, maxRight: int) -> int:
    rows, cols = len(grid), len(grid[0])
    unreached = rows * cols
    lefts = [[unreached] * cols for _ in range(rows)]
    lefts[r][c] = 0
    moves = ((-1, 0, 0), (1, 0, 0), (0, 1, 0), (0, -1, 1))
    dq = deque([(r, c)])
    while dq:
        y, x = dq.popleft()
        for dy, dx, cost in moves:
            ny, nx = y + dy, x + dx
            if ny < 0 or nx < 0 or ny >= rows or nx >= cols or grid[ny][nx] == '*':
                continue
            if lefts[y][x] + cost < lefts[ny][nx]:
                lefts[ny][nx] = lefts[y][x] + cost
                if cost == 0:
                    dq.appendleft((ny, nx))
                else:
                    dq.append((ny, nx))
    count = 0
    for y in range(rows):
        for x in range(cols):
            used = lefts[y][x]
            if used < unreached and used <= maxLeft and used + x - c <= maxRight:
                count += 1
    return count
