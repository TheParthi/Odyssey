from typing import Any, List, Optional
from collections import deque
import heapq

import math


def solve(A: str, B: str) -> str:
    def sum_ints(x, y):
        return x + y

    def sum_decimals(x, y):
        cents = math.floor(x * 100 + 0.5) + math.floor(y * 100 + 0.5)
        sign = '-' if cents < 0 else ''
        a = abs(cents)
        return sign + str(a // 100) + '.' + str(a % 100).zfill(2)

    if '.' in A or '.' in B:
        return sum_decimals(float(A), float(B))
    return str(sum_ints(int(A), int(B)))
