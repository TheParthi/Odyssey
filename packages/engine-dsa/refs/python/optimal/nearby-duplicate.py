from typing import List


def solve(arr: List[int], k: int) -> bool:
    last = {}
    for i, x in enumerate(arr):
        if x in last and i - last[x] <= k:
            return True
        last[x] = i
    return False
