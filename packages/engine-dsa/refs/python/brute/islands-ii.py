from typing import Any, List, Optional

def solve(rows: int, cols: int, ops: List[List[int]]) -> List[int]:
    grid = [[0] * cols for _ in range(rows)]
    answer = []
    for r, c in ops:
        grid[r][c] = 1
        seen = [[False] * cols for _ in range(rows)]
        count = 0
        for i in range(rows):
            for j in range(cols):
                if grid[i][j] == 0 or seen[i][j]:
                    continue
                count += 1
                seen[i][j] = True
                stack = [(i, j)]
                while stack:
                    y, x = stack.pop()
                    for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                        if ny < 0 or ny >= rows or nx < 0 or nx >= cols or grid[ny][nx] != 1 or seen[ny][nx]:
                            continue
                        seen[ny][nx] = True
                        stack.append((ny, nx))
        answer.append(count)
    return answer
