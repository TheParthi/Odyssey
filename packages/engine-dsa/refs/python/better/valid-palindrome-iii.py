import sys


def solve(s: str, k: int) -> bool:
    sys.setrecursionlimit(10000)
    n = len(s)
    memo = [[-1] * n for _ in range(n)]

    def delete(i: int, j: int) -> int:
        if i >= j:
            return 0
        if memo[i][j] != -1:
            return memo[i][j]
        if s[i] == s[j]:
            memo[i][j] = delete(i + 1, j - 1)
        else:
            memo[i][j] = 1 + min(delete(i + 1, j), delete(i, j - 1))
        return memo[i][j]

    return delete(0, n - 1) <= k
