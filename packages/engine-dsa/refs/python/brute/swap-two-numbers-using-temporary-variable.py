from typing import List


def solve(A: int, B: int) -> List[int]:
    copy_a = A
    copy_b = B
    A = copy_b
    B = copy_a
    return [A, B]
