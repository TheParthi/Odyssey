from typing import Any, List, Optional

def solve(heights: List[List[int]]) -> List[List[int]]:
    rows, cols = len(heights), len(heights[0])
    dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    reach = []
    for ocean in range(2):
        seen = [[False] * cols for _ in range(rows)]
        queue = []
        for r in range(rows):
            for c in range(cols):
                if (r == 0 or c == 0) if ocean == 0 else (r == rows - 1 or c == cols - 1):
                    seen[r][c] = True
                    queue.append((r, c))
        head = 0
        while head < len(queue):
            r, c = queue[head]
            head += 1
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and not seen[nr][nc] and heights[nr][nc] >= heights[r][c]:
                    seen[nr][nc] = True
                    queue.append((nr, nc))
        reach.append(seen)
    both = []
    for r in range(rows):
        for c in range(cols):
            if reach[0][r][c] and reach[1][r][c]:
                both.append([r, c])
    return both
