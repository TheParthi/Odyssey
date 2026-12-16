from typing import List


def solve(a: List[int], b: List[int], k: int) -> int:
    return sorted(a + b)[k - 1]
