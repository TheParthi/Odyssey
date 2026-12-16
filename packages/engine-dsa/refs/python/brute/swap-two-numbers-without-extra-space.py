from typing import List


def solve(A: int, B: int) -> List[int]:
    temp = A
    A = B
    B = temp
    return [A, B]
