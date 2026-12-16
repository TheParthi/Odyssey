def solve(s: str) -> int:
    n = len(s)
    letters = list(dict.fromkeys(s))
    none = len(letters)
    dp = [[[0] * (none + 1) for _ in range(n + 1)] for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(i + 1, n):
            code = letters.index(s[i])
            row = dp[i][j]
            for c in range(none + 1):
                if s[i] == s[j] and code != c:
                    row[c] = 2 + dp[i + 1][j - 1][code]
                else:
                    row[c] = max(dp[i + 1][j][c], dp[i][j - 1][c])
    return dp[0][n - 1][none] if n > 0 else 0
