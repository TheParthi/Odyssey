import sys


def solve(x: int, y: int) -> int:
    sys.setrecursionlimit(100000)
    memo = {}

    def best(a, b):
        a, b = abs(a), abs(b)
        if a + b == 0:
            return 0
        if a + b == 2:
            return 2
        if (a, b) in memo:
            return memo[(a, b)]
        moves = min(best(a - 1, b - 2), best(a - 2, b - 1)) + 1
        memo[(a, b)] = moves
        return moves

    return best(x, y)
