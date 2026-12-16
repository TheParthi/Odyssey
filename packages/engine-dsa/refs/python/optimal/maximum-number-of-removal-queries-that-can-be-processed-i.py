from typing import List


def solve(nums: List[int], queries: List[int]) -> int:
    n, m = len(nums), len(queries)
    f = [[0] * (n + 1) for _ in range(n + 1)]
    best = 0
    for i in range(n + 1):
        for j in range(n + 1 - i):
            if i > 0:
                k = f[i - 1][j]
                f[i][j] = max(f[i][j], k + 1 if k < m and nums[i - 1] >= queries[k] else k)
            if j > 0:
                k = f[i][j - 1]
                f[i][j] = max(f[i][j], k + 1 if k < m and nums[n - j] >= queries[k] else k)
            best = max(best, f[i][j])
    return best
