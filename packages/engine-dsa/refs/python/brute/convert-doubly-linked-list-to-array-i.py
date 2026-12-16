from typing import Any, List, Optional

def solve(values: List[int]) -> List[int]:
    n = 0
    for _ in values:
        n += 1
    arr = [0] * n
    k = 0
    for value in values:
        arr[k] = value
        k += 1
    return arr
