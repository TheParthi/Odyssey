def solve(sentence: str, k: int) -> int:
    lens = [len(w) for w in sentence.split(' ')]
    n = len(lens)
    INF = float('inf')
    dp = [INF] * n
    for i in range(n - 1, -1, -1):
        length = -1
        for j in range(i, n):
            length += lens[j] + 1
            if length > k:
                break
            if j == n - 1:
                dp[i] = 0
            else:
                dp[i] = min(dp[i], (k - length) * (k - length) + dp[j + 1])
    return dp[0]
