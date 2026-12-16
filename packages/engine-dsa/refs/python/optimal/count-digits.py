import math


def solve(n: int) -> int:
    if n == 0:
        return 1
    return math.floor(math.log10(n)) + 1
