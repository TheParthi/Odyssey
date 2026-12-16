from typing import Any, List, Optional

def solve(values: List[int]) -> List[int]:
    arr = list(values)
    for i in range(0, len(arr) - 1, 2):
        arr[i], arr[i + 1] = arr[i + 1], arr[i]
    return arr
