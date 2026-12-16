from typing import List


def solve(grid: List[List[str]]) -> int:
    rows, cols = len(grid), len(grid[0])
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    best = -1
    for fr in range(rows):
        for fc in range(cols):
            if grid[fr][fc] != '#':
                continue
            dist = [[-1] * cols for _ in range(rows)]
            dist[fr][fc] = 0
            queue = [(fr, fc)]
            head = 0
            r, c = fr, fc
            while head < len(queue):
                r, c = queue[head]
                head += 1
                if grid[r][c] == '*':
                    break
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    if nr < 0 or nr >= rows or nc < 0 or nc >= cols:
                        continue
                    if grid[nr][nc] == 'X' or dist[nr][nc] != -1:
                        continue
                    dist[nr][nc] = dist[r][c] + 1
                    queue.append((nr, nc))
            if grid[r][c] == '*' and (best == -1 or dist[r][c] < best):
                best = dist[r][c]
    return best
