from typing import List


def solve(arr: List[int], k: int) -> int:
    missing = i = 0
    x = 1
    while True:
        if i < len(arr) and arr[i] == x:
            i += 1
        else:
            missing += 1
            if missing == k:
                return x
        x += 1
