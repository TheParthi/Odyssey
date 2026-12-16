from typing import List


def solve(arr: List[int]) -> int:
    m = arr[0]
    for x in arr[1:]:
        if x < m:
            m = x
    return m
