def solve(s: str) -> int:
    n = len(s)
    prev = [0] * (n + 1)
    best = 0
    for i in range(1, n + 1):
        cur = [0] * (n + 1)
        a = s[i - 1]
        for j in range(i + 1, n + 1):
            if a == s[j - 1]:
                v = prev[j - 1] + 1
                cur[j] = v
                if v > best:
                    best = v
        prev = cur
    return best
