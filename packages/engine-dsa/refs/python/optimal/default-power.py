from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, exp: int) -> int:
    def power(base, e=2):
        result, b, left = 1, base, e
        while left > 0:
            if left % 2 == 1:
                result *= b
            b *= b
            left //= 2
        return result

    if exp == -1:
        return power(n)
    return power(n, exp)
