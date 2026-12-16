from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    row_mask = [0] * m
    col_mask = [0] * n
    start = 0
    for i in range(m):
        for j in range(n):
            bit = 1 << (i * n + j)
            row_mask[i] |= bit
            col_mask[j] |= bit
            if grid[i][j] == 1:
                start |= bit
    seen = {start}
    level = [start]
    ops = 0
    while 0 not in seen:
        nxt = []
        for mask in level:
            for cell in range(m * n):
                if (mask >> cell) & 1:
                    after = mask & ~(row_mask[cell // n] | col_mask[cell % n])
                    if after not in seen:
                        seen.add(after)
                        nxt.append(after)
        level = nxt
        ops += 1
    return ops
