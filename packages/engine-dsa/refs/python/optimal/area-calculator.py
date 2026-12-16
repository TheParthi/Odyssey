from typing import Any, List, Optional
from collections import deque
import heapq

def solve(r: int, l: int, b: int) -> List[int]:
    def area(*sides):
        if len(sides) == 1:
            return 314 * sides[0] * sides[0] // 100
        return sides[0] * sides[1]

    return [area(r), area(l, b)]
