from typing import List


def solve(n: int, grid: List[str]) -> int:
    def paths(r, c):
        if r >= n or c >= n:
            return 0
        if grid[r][c] == '*':
            return 0
        if r == n - 1 and c == n - 1:
            return 1
        return (paths(r + 1, c) + paths(r, c + 1)) % 1000000007

    return paths(0, 0)
