import math
from typing import List


def solve(length: float, width: float) -> List[float]:
    a = math.floor(length * 1000 + 0.5)
    b = math.floor(width * 1000 + 0.5)
    return [a * b / 1000000, 2 * (a + b) / 1000]
