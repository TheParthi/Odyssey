from typing import List


def solve(grid: List[List[int]]) -> int:
    all_values: List[int] = []
    for row in grid:
        for v in row:
            all_values.append(v)
    all_values.sort()
    return all_values[len(all_values) // 2]
