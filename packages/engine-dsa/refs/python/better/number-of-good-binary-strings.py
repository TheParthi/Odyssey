import sys


def solve(minLength: int, maxLength: int, oneGroup: int, zeroGroup: int) -> int:
    sys.setrecursionlimit(max(10000, maxLength + 1000))
    MOD = 1000000007
    memo = [-1] * (maxLength + 1)

    def grow(length):
        if memo[length] != -1:
            return memo[length]
        count = 1 if length >= minLength else 0
        if length + oneGroup <= maxLength:
            count = (count + grow(length + oneGroup)) % MOD
        if length + zeroGroup <= maxLength:
            count = (count + grow(length + zeroGroup)) % MOD
        memo[length] = count
        return count

    return grow(0)
