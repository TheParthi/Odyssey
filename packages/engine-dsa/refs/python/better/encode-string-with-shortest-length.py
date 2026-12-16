import sys


def solve(s: str) -> str:
    sys.setrecursionlimit(10000)
    memo = {}

    def enc(t: str) -> str:
        if not t:
            return ''
        if t in memo:
            return memo[t]
        best = t[0] + enc(t[1:])
        p = 1
        while p * 2 <= len(t):
            r = 2
            while r * p <= len(t):
                if t[:r * p] != t[:p] * r:
                    break
                block = str(r) + '[' + enc(t[:p]) + ']'
                if len(block) < r * p:
                    c = block + enc(t[r * p:])
                    if len(c) < len(best) or (len(c) == len(best) and c < best):
                        best = c
                r += 1
            p += 1
        memo[t] = best
        return best

    return enc(s)
