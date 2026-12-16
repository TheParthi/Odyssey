from typing import List


def solve(grid: List[List[int]]) -> int:
    m, n = len(grid), len(grid[0])
    match = [-1] * n

    def try_boy(i, visited):
        for j in range(n):
            if grid[i][j] == 1 and not visited[j]:
                visited[j] = True
                if match[j] == -1 or try_boy(match[j], visited):
                    match[j] = i
                    return True
        return False

    count = 0
    for i in range(m):
        if try_boy(i, [False] * n):
            count += 1
    return count
