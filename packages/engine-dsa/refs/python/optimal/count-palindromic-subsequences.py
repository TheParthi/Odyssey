def solve(s: str) -> int:
    n = len(s)
    if n == 0:
        return 0
    below = [0] * n
    for i in range(n - 1, -1, -1):
        row = [0] * n
        row[i] = 1
        for j in range(i + 1, n):
            if s[i] == s[j]:
                row[j] = below[j] + row[j - 1] + 1
            else:
                row[j] = below[j] + row[j - 1] - below[j - 1]
        below = row
    return below[n - 1]
