from typing import List


def solve(arr: List[int]) -> int:
    for i, v in enumerate(arr):
        if v == i:
            return i
    return -1
