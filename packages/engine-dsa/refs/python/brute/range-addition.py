from typing import List


def solve(length: int, updates: List[List[int]]) -> List[int]:
    arr = [0] * length
    for start, end, inc in updates:
        for i in range(start, end + 1):
            arr[i] += inc
    return arr
