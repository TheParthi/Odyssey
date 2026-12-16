from typing import List


def solve(arr: List[int]) -> int:
    n = len(arr)
    i = 1
    cmp = (arr[1] > arr[0]) - (arr[1] < arr[0])
    while cmp == 0 and i < n - 1:
        i += 1
        cmp = (arr[i] > arr[0]) - (arr[i] < arr[0])
    if cmp > 0:
        return i
    return 0
