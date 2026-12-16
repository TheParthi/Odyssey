from typing import Any, List, Optional

def solve(image: List[List[int]], sr: int, sc: int, newColor: int) -> List[List[int]]:
    old = image[sr][sc]
    rows, cols = len(image), len(image[0])
    filled = [[False] * cols for _ in range(rows)]
    filled[sr][sc] = True
    changed = True
    while changed:
        changed = False
        for r in range(rows):
            for c in range(cols):
                if filled[r][c] or image[r][c] != old:
                    continue
                if any(0 <= y < rows and 0 <= x < cols and filled[y][x] for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1))):
                    filled[r][c] = True
                    changed = True
    return [[newColor if filled[r][c] else image[r][c] for c in range(cols)] for r in range(rows)]
