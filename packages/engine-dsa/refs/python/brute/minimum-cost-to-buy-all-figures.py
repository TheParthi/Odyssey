def solve(s: str) -> int:
    n = len(s)
    days = [d for d in range(1, n + 1) if s[d - 1] == '1']
    total = n * (n + 1) // 2
    best = total
    for k in range(1, len(days) + 1):
        chosen = days[len(days) - k:]
        ok = True
        saved = 0
        for j in range(k):
            if chosen[j] - (j + 1) < j + 1:
                ok = False
            saved += chosen[j]
        if ok:
            best = min(best, total - saved)
    return best
