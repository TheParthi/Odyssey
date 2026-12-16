def solve(n: int, m: int) -> int:
    primes = []
    x = 2
    while len(primes) < m:
        d = 2
        is_prime = True
        while d * d <= x:
            if x % d == 0:
                is_prime = False
                break
            d += 1
        if is_prime:
            primes.append(x)
        x += 1
    INF = float('inf')
    dp = [INF] * (n + 1)
    dp[0] = 0
    for a in range(1, n + 1):
        for p in primes:
            if p <= a and dp[a - p] + 1 < dp[a]:
                dp[a] = dp[a - p] + 1
    return -1 if dp[n] == INF else dp[n]
