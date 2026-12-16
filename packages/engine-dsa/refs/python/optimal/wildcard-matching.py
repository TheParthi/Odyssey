def solve(str: str, pat: str) -> bool:
    n = len(pat)
    prev = [True] + [False] * n
    for j in range(1, n + 1):
        prev[j] = prev[j - 1] and pat[j - 1] == '*'
    for i in range(1, len(str) + 1):
        cur = [False] * (n + 1)
        for j in range(1, n + 1):
            p = pat[j - 1]
            if p == '*':
                cur[j] = cur[j - 1] or prev[j]
            elif p == '?' or p == str[i - 1]:
                cur[j] = prev[j - 1]
        prev = cur
    return prev[n]
