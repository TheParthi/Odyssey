from typing import List


def solve(grid: List[List[int]]) -> int:
    best = float('inf')

    def pick(r: int, acc: int) -> None:
        nonlocal best
        if r == len(grid):
            best = min(best, acc)
            return
        for value in grid[r]:
            pick(r + 1, acc | value)

    pick(0, 0)
    return int(best)
