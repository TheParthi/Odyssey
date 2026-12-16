from typing import List


def solve(prices: List[int]) -> int:
    n = len(prices)
    f = [0] * n
    for i in range(n - 1, -1, -1):
        if 2 * i + 2 >= n:
            f[i] = prices[i]
            continue
        best = f[i + 1]
        for j in range(i + 2, 2 * i + 3):
            if f[j] < best:
                best = f[j]
        f[i] = prices[i] + best
    return f[0]
