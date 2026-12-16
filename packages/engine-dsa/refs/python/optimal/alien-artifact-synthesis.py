def solve(a: str, b: str) -> int:
    n, m = len(a), len(b)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    best = 0
    for i in range(1, n + 1):
        row, up = dp[i], dp[i - 1]
        ai = a[i - 1]
        for j in range(1, m + 1):
            v = max(0, up[j] - 1, row[j - 1] - 1)
            if ai == b[j - 1] and up[j - 1] + 2 > v:
                v = up[j - 1] + 2
            row[j] = v
            if v > best:
                best = v
    return best
