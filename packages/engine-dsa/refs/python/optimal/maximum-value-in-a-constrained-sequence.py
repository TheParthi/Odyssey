from typing import List


def solve(n: int, restrictions: List[List[int]], diff: List[int]) -> int:
    top = sum(diff)
    lim = [top] * n
    lim[0] = 0
    for idx, max_val in restrictions:
        lim[idx] = min(lim[idx], max_val)
    for i in range(1, n):
        lim[i] = min(lim[i], lim[i - 1] + diff[i - 1])
    for i in range(n - 2, -1, -1):
        lim[i] = min(lim[i], lim[i + 1] + diff[i])
    return max(lim)
