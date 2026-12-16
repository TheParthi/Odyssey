from typing import List


def solve(A: int, B: int) -> List[int]:
    A = A + B
    B = A - B
    A = A - B
    return [A, B]
