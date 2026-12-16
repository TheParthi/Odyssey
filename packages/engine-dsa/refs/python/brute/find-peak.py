from typing import List


def solve(arr: List[int]) -> Result:
    n = len(arr)
    for i in range(n):
        left_ok = i == 0 or arr[i - 1] < arr[i]
        right_ok = i == n - 1 or arr[i] > arr[i + 1]
        if left_ok and right_ok:
            return Result(arr, i)
    return Result(arr, -1)
