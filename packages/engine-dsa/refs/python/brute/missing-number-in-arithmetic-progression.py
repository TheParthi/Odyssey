from typing import List


def solve(arr: List[int]) -> int:
    n = len(arr)
    d = (arr[n - 1] - arr[0]) // n
    for i in range(1, n):
        if arr[i] != arr[0] + i * d:
            return arr[0] + i * d
    return arr[0]
