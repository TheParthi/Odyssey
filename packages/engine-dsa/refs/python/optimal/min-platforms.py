from typing import Any, List, Optional


def solve(arrival: List[int], departure: List[int]) -> int:
    arr, dep = sorted(arrival), sorted(departure)
    i = j = on = most = 0
    while i < len(arr):
        if arr[i] <= dep[j]:
            on += 1
            most = max(most, on)
            i += 1
        else:
            on -= 1
            j += 1
    return most