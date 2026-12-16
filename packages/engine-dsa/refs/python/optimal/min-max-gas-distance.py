import math
from typing import Any, List, Optional

def solve(arr: List[int], k: int) -> float:
    lo, hi = 0.0, 0.0
    for i in range(1, len(arr)):
        hi = max(hi, arr[i] - arr[i - 1])
    while hi - lo > 1e-6:
        mid = (lo + hi) / 2
        need = 0
        for i in range(1, len(arr)):
            need += math.ceil((arr[i] - arr[i - 1]) / mid) - 1
        if need <= k:
            hi = mid
        else:
            lo = mid
    best = 0.0
    for i in range(1, len(arr)):
        gap = arr[i] - arr[i - 1]
        best = max(best, gap / math.ceil(gap / hi))
    return math.floor(best * 1e6 + 0.5) / 1e6
