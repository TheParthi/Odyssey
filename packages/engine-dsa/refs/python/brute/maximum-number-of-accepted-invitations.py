from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    taken = [False] * n

    def best(i):
        if i == m:
            return 0
        most = best(i + 1)
        for j in range(n):
            if grid[i][j] == 1 and not taken[j]:
                taken[j] = True
                most = max(most, 1 + best(i + 1))
                taken[j] = False
        return most

    return best(0)
