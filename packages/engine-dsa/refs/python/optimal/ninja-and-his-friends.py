from typing import List


def solve(grid: List[List[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    nxt = None
    for r in range(rows - 1, -1, -1):
        cur = [[0] * cols for _ in range(cols)]
        for a in range(cols):
            for b in range(cols):
                best = 0
                if r < rows - 1:
                    for da in range(max(-1, -a), min(1, cols - 1 - a) + 1):
                        for db in range(max(-1, -b), min(1, cols - 1 - b) + 1):
                            best = max(best, nxt[a + da][b + db])
                cur[a][b] = (grid[r][a] if a == b else grid[r][a] + grid[r][b]) + best
        nxt = cur
    return nxt[0][cols - 1]
