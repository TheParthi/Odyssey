from typing import Any, List, Optional


def solve(arr1: List[int], arr2: List[int], arr3: List[int]) -> List[int]:
    seen = {}
    for x in list(arr1) + list(arr2) + list(arr3):
        seen[x] = seen.get(x, 0) + 1
    out = []
    for x in arr1:
        if seen.get(x) == 3:
            out.append(x)
    return out
