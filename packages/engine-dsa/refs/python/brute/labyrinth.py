from typing import Any, List, Optional

def solve(grid: List[str]) -> str:
    rows, cols = len(grid), len(grid[0])
    moves = [(1, 0, 'D'), (0, -1, 'L'), (0, 1, 'R'), (-1, 0, 'U')]
    start = (0, 0)
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 'A':
                start = (r, c)
    seen = [[False] * cols for _ in range(rows)]
    seen[start[0]][start[1]] = True
    queue = [(start[0], start[1], '')]
    head = 0
    while head < len(queue):
        r, c, path = queue[head]
        head += 1
        if grid[r][c] == 'B':
            return path
        for dr, dc, letter in moves:
            nr, nc = r + dr, c + dc
            if nr < 0 or nc < 0 or nr >= rows or nc >= cols:
                continue
            if grid[nr][nc] == '#' or seen[nr][nc]:
                continue
            seen[nr][nc] = True
            queue.append((nr, nc, path + letter))
    return ''
