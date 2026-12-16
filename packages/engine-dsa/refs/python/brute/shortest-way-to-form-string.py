def solve(source: str, target: str) -> int:
    n = len(target)
    dp = [n + 1] * (n + 1)
    dp[0] = 0
    for j in range(1, n + 1):
        for i in range(j):
            if dp[i] > n:
                continue
            p = i
            q = 0
            while q < len(source) and p < j:
                if source[q] == target[p]:
                    p += 1
                q += 1
            if p == j and dp[i] + 1 < dp[j]:
                dp[j] = dp[i] + 1
    return -1 if dp[n] > n else dp[n]
