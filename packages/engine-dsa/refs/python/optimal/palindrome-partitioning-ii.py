def solve(s: str) -> int:
    n = len(s)

    def is_pal(a: int, b: int) -> bool:
        while a < b:
            if s[a] != s[b]:
                return False
            a += 1
            b -= 1
        return True

    dp = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        best = float('inf')
        for j in range(i, n):
            if is_pal(i, j):
                best = min(best, 1 + dp[j + 1])
        dp[i] = best
    return dp[0] - 1
