import sys


def solve(n: int) -> int:
    sys.setrecursionlimit(max(1000, n + 100))

    def go(k):
        return 0 if k == 0 else k + go(k - 1)

    return go(n)
