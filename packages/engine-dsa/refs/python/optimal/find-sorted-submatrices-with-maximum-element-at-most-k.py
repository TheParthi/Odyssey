from typing import List


def solve(grid: List[List[int]], k: int) -> int:
    m, n = len(grid), len(grid[0])
    run = [[0] * n for _ in range(m)]
    for i in range(m):
        for j in range(n - 1, -1, -1):
            if grid[i][j] > k:
                run[i][j] = 0
            elif j + 1 < n and grid[i][j] >= grid[i][j + 1]:
                run[i][j] = run[i][j + 1] + 1
            else:
                run[i][j] = 1
    total = 0
    for j in range(n):
        st, acc = [], []
        for i in range(m):
            while st and run[st[-1]][j] >= run[i][j]:
                st.pop()
                acc.pop()
            cur = run[i][j] * (i + 1) if not st else acc[-1] + run[i][j] * (i - st[-1])
            st.append(i)
            acc.append(cur)
            total += cur
    return total
