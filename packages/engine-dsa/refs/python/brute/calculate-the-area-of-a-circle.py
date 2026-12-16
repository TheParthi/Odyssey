from typing import Any, List, Optional

import math


def solve(r: int) -> float:
    square = 0
    for _ in range(r):
        square += r
    area = 3.14 * square
    return math.floor(area * 10 + 0.5) / 10
