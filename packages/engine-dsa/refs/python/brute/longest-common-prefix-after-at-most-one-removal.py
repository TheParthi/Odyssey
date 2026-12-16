def solve(s: str, t: str) -> int:
    best = 0
    for k in range(-1, len(s)):
        r = s if k < 0 else s[:k] + s[k + 1:]
        p = 0
        while p < len(r) and p < len(t) and r[p] == t[p]:
            p += 1
        best = max(best, p)
    return best
