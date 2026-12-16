from typing import List


def solve(a: int, b: int) -> List[int]:
    temp = a
    a = b
    b = temp
    return [a, b]
