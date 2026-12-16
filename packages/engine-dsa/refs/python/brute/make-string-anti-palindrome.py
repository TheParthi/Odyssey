import sys


def solve(s: str) -> str:
    sys.setrecursionlimit(10000)
    letters = sorted(set(s))
    left = [s.count(c) for c in letters]
    n = len(s)
    out = []

    def fill(pos: int) -> bool:
        if pos == n:
            return True
        for t in range(len(letters)):
            if left[t] == 0:
                continue
            if pos * 2 >= n and letters[t] == out[n - 1 - pos]:
                continue
            left[t] -= 1
            out.append(letters[t])
            if fill(pos + 1):
                return True
            out.pop()
            left[t] += 1
        return False

    if fill(0):
        return ''.join(out)
    return '-1'
