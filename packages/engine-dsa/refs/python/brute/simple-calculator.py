from typing import List


def solve(a: int, b: int) -> List[int]:
    total = a + b
    diff = a - b
    prod = 0
    for _ in range(b):
        prod += a
    quot = 0
    rem = a
    while rem >= b:
        rem -= b
        quot += 1
    return [total, diff, prod, quot, rem]
