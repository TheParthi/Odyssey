def solve(a: int, b: int) -> int:
    dp = [[0] * (b + 1) for _ in range(a + 1)]
    for w in range(1, a + 1):
        for h in range(1, b + 1):
            if w == h:
                continue
            best = w * h
            for x in range(1, w):
                v = 1 + dp[x][h] + dp[w - x][h]
                if v < best:
                    best = v
            row = dp[w]
            for y in range(1, h):
                v = 1 + row[y] + row[h - y]
                if v < best:
                    best = v
            row[h] = best
    return dp[a][b]
