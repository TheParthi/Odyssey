from typing import List


def solve(grid: List[List[int]]) -> int:
    max_val = max(max(row) for row in grid)
    bits = 0
    while (1 << bits) <= max_val:
        bits += 1
    ans = (1 << bits) - 1
    for b in range(bits - 1, -1, -1):
        trial = ans & ~(1 << b)
        if all(any((x | trial) == trial for x in row) for row in grid):
            ans = trial
    return ans
