def solve(n: int) -> int:
    dp = [0]
    for v in range(1, n + 1):
        best = float('inf')
        x = v
        while x > 0:
            d = x % 10
            x //= 10
            if d > 0:
                best = min(best, dp[v - d] + 1)
        dp.append(best)
    return dp[n]
