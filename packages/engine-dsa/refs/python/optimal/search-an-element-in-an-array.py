from typing import List


def solve(arr: List[int], k: int) -> int:
    for i, x in enumerate(arr):
        if x == k:
            return i
    return -1
