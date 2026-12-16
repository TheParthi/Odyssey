def solve(s: str) -> str:
    n = len(s)
    if n == 0:
        return ''
    dp = [[''] * n for _ in range(n)]
    for ln in range(1, n + 1):
        for i in range(0, n - ln + 1):
            j = i + ln - 1
            t = s[i:j + 1]
            best = t
            for k in range(i, j):
                c = dp[i][k] + dp[k + 1][j]
                if len(c) < len(best) or (len(c) == len(best) and c < best):
                    best = c
            p = 1
            while p * 2 <= ln:
                if ln % p == 0 and t == t[:p] * (ln // p):
                    c = str(ln // p) + '[' + dp[i][i + p - 1] + ']'
                    if len(c) < ln and (len(c) < len(best) or (len(c) == len(best) and c < best)):
                        best = c
                p += 1
            dp[i][j] = best
    return dp[0][n - 1]
