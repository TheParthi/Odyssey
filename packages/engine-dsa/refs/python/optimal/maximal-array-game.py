from typing import List


def solve(arr: List[int]) -> int:
    n = len(arr)
    d = arr[:]
    for length in range(2, n + 1):
        for l in range(0, n - length + 1):
            r = l + length - 1
            d[l] = max(arr[l] - d[l + 1], arr[r] - d[l])
    return (sum(arr) + d[0]) // 2
