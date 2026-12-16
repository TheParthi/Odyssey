from typing import List


def solve(sensor1: List[int], sensor2: List[int]) -> int:
    n = len(sensor1)
    i = 0
    while i < n - 1 and sensor1[i] == sensor2[i]:
        i += 1
    while i < n - 1:
        if sensor1[i + 1] != sensor2[i]:
            return 1
        if sensor2[i + 1] != sensor1[i]:
            return 2
        i += 1
    return -1
