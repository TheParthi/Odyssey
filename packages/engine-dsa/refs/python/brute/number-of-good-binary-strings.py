import sys


def solve(minLength: int, maxLength: int, oneGroup: int, zeroGroup: int) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007

    def grow(length):
        count = 1 if length >= minLength else 0
        if length + oneGroup <= maxLength:
            count = (count + grow(length + oneGroup)) % MOD
        if length + zeroGroup <= maxLength:
            count = (count + grow(length + zeroGroup)) % MOD
        return count

    return grow(0)
