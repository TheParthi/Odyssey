from typing import Any, List, Optional

def solve(values: List[int]) -> List[int]:
    arr = list(values)
    arr.sort()
    out = [0] * len(values)
    k = 0
    for i in range(len(values)):
        out[i] = arr[k]
        k += 1
    return out
