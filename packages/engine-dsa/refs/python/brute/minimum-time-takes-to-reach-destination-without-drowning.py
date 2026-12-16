from typing import List


def solve(land: List[List[str]]) -> int:
    rows, cols = len(land), len(land[0])
    dirs = ((1, 0), (-1, 0), (0, 1), (0, -1))
    wet = [[ch == '*' for ch in line] for line in land]
    seen = [[ch == 'S' for ch in line] for line in land]
    here = [(i, j) for i in range(rows) for j in range(cols) if land[i][j] == 'S']
    time = 0
    while here:
        time += 1
        spread = [line[:] for line in wet]
        for r in range(rows):
            for c in range(cols):
                if not wet[r][c] and land[r][c] in ('.', 'S'):
                    for a, b in dirs:
                        y, x = r + a, c + b
                        if 0 <= y < rows and 0 <= x < cols and wet[y][x]:
                            spread[r][c] = True
                            break
        nxt = []
        for r, c in here:
            for dr, dc in dirs:
                y, x = r + dr, c + dc
                if y < 0 or y >= rows or x < 0 or x >= cols or seen[y][x]:
                    continue
                if land[y][x] == 'D':
                    return time
                if land[y][x] == '.' and not spread[y][x]:
                    seen[y][x] = True
                    nxt.append((y, x))
        wet = spread
        here = nxt
    return -1
