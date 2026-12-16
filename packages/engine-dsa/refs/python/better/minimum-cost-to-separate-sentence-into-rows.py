import sys


def solve(sentence: str, k: int) -> int:
    sys.setrecursionlimit(10000)
    lens = [len(w) for w in sentence.split(' ')]
    n = len(lens)
    memo = [None] * n

    def cut(i):
        if memo[i] is not None:
            return memo[i]
        best = float('inf')
        length = -1
        for j in range(i, n):
            length += lens[j] + 1
            if length > k:
                break
            if j == n - 1:
                best = 0
                break
            best = min(best, (k - length) * (k - length) + cut(j + 1))
        memo[i] = best
        return best

    return cut(0)
