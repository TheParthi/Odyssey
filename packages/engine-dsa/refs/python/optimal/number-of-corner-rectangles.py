from typing import List


def solve(grid: List[List[int]]) -> int:
    n = len(grid[0])
    seen = {}
    count = 0
    for row in grid:
        for c1 in range(n):
            if row[c1] == 1:
                for c2 in range(c1 + 1, n):
                    if row[c2] == 1:
                        key = c1 * n + c2
                        before = seen.get(key, 0)
                        count += before
                        seen[key] = before + 1
    return count
