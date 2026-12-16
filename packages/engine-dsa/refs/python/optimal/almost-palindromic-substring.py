def solve(s: str) -> int:
    n = len(s)
    pal = [[True] * (n + 1) for _ in range(n + 1)]
    almost = [[True] * (n + 1) for _ in range(n + 1)]
    best = 0
    for length in range(2, n + 1):
        for i in range(0, n - length + 1):
            j = i + length - 1
            same = s[i] == s[j]
            pal[i][j] = same and pal[i + 1][j - 1]
            almost[i][j] = (same and almost[i + 1][j - 1]) or pal[i + 1][j] or pal[i][j - 1]
            if almost[i][j]:
                best = length
    return best
