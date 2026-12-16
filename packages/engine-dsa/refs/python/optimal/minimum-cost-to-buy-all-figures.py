def solve(s: str) -> int:
    n = len(s)
    days = [d for d in range(1, n + 1) if s[d - 1] == '1']
    lo, hi = 0, len(days)
    while lo < hi:
        k = (lo + hi + 1) // 2
        start = len(days) - k
        ok = all(days[start + j] >= 2 * (j + 1) for j in range(k))
        if ok:
            lo = k
        else:
            hi = k - 1
    cost = n * (n + 1) // 2
    for j in range(len(days) - lo, len(days)):
        cost -= days[j]
    return cost
