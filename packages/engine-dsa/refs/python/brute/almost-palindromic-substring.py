def solve(s: str) -> int:
    best = 0
    n = len(s)
    for i in range(n):
        for j in range(i + 2, n + 1):
            for d in range(i, j):
                t = s[i:d] + s[d + 1:j]
                if t == t[::-1] and j - i > best:
                    best = j - i
    return best
