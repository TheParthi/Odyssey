import sys


def solve(eggs: int, floors: int) -> int:
    sys.setrecursionlimit(10000)
    memo = [[-1] * (floors + 1) for _ in range(eggs + 1)]

    def drops(e: int, f: int) -> int:
        if f == 0:
            return 0
        if e == 1:
            return f
        if memo[e][f] != -1:
            return memo[e][f]
        best = f
        for x in range(1, f + 1):
            best = min(best, 1 + max(drops(e - 1, x - 1), drops(e, f - x)))
        memo[e][f] = best
        return best

    return drops(eggs, floors)
