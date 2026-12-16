def solve(str1: str, str2: str) -> str:
    m, n = len(str1), len(str2)
    dp = [[i + j for j in range(n + 1)] for i in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if str1[i - 1] == str2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1])
    i, j = m, n
    out = []
    while i > 0 and j > 0:
        if str1[i - 1] == str2[j - 1]:
            out.append(str1[i - 1])
            i -= 1
            j -= 1
        elif dp[i - 1][j] <= dp[i][j - 1]:
            out.append(str1[i - 1])
            i -= 1
        else:
            out.append(str2[j - 1])
            j -= 1
    return str1[:i] + str2[:j] + ''.join(reversed(out))
