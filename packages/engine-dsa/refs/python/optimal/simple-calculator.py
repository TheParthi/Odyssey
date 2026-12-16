from typing import List


def solve(a: int, b: int) -> List[int]:
    quot = abs(a) // abs(b) * (1 if (a >= 0) == (b > 0) else -1)
    rem = a - b * quot
    return [a + b, a - b, a * b, quot, rem]
