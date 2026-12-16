from typing import Any, List, Optional
import math

def solve(arr: List[int]) -> int:
    MOD = 10**9 + 7
    total = 0
    for i in range(len(arr)):
        low = arr[i]
        for j in range(i, len(arr)):
            low = min(low, arr[j])
            total = int(math.fmod(total + low, MOD))
    return total
