from typing import List


def solve(length: int, updates: List[List[int]]) -> List[int]:
    diff = [0] * (length + 1)
    for start, end, inc in updates:
        diff[start] += inc
        diff[end + 1] -= inc
    arr = [0] * length
    running = 0
    for i in range(length):
        running += diff[i]
        arr[i] = running
    return arr
