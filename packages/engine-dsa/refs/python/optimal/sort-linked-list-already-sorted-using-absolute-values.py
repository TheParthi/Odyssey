from typing import List


def solve(values: List[int]) -> List[int]:
    if not values:
        return []
    neg = [v for v in values[1:] if v < 0]
    return neg[::-1] + [values[0]] + [v for v in values[1:] if v >= 0]
