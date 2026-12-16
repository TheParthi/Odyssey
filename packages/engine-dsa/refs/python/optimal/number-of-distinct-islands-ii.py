from typing import List

WAYS = [(1, 0, 0, 1), (1, 0, 0, -1), (-1, 0, 0, 1), (-1, 0, 0, -1),
        (0, 1, 1, 0), (0, 1, -1, 0), (0, -1, 1, 0), (0, -1, -1, 0)]


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    seen = [[False] * cols for _ in range(rows)]
    shapes = set()
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 0 or seen[r][c]:
                continue
            seen[r][c] = True
            stack = [(r, c)]
            cells = []
            while stack:
                cy, cx = stack.pop()
                cells.append((cy, cx))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    y, x = cy + dy, cx + dx
                    if 0 <= y < rows and 0 <= x < cols and grid[y][x] == 1 and not seen[y][x]:
                        seen[y][x] = True
                        stack.append((y, x))
            best = None
            for a, b, cc, d in WAYS:
                pts = sorted((a * p + b * q, cc * p + d * q) for p, q in cells)
                key = tuple((p - pts[0][0], q - pts[0][1]) for p, q in pts)
                if best is None or key < best:
                    best = key
            shapes.add(best)
    return len(shapes)
