from typing import List


def solve(values: List[int], val: int) -> List[int]:
    return [v for v in values if v < val] + [v for v in values if v >= val]
