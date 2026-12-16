from typing import List


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    total = sum(1 for row in grid for v in row if v == 1)
    best = -1
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != 0:
                continue
            seen = [[False] * cols for _ in range(rows)]
            seen[r][c] = True
            queue = [(r, c, 0)]
            head = 0
            found = 0
            s = 0
            while head < len(queue):
                cr, cc, d = queue[head]
                head += 1
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    y, x = cr + dr, cc + dc
                    if 0 <= y < rows and 0 <= x < cols and not seen[y][x] and grid[y][x] != 2:
                        seen[y][x] = True
                        if grid[y][x] == 1:
                            found += 1
                            s += d + 1
                        else:
                            queue.append((y, x, d + 1))
            if found == total and (best == -1 or s < best):
                best = s
    return best
