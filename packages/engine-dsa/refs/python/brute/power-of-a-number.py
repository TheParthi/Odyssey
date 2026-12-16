import sys


def solve(base: int, exponent: int) -> int:
    sys.setrecursionlimit(10000 + 2 * exponent)

    def power(e):
        if e == 0:
            return 1
        rest = power(e - 1)
        return base * rest

    return power(exponent)
