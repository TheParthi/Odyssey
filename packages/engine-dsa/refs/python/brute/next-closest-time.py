def solve(time: str) -> str:
    digits = sorted(set(time.replace(':', '')))
    start = int(time[:2]) * 60 + int(time[3:])
    best = time
    best_gap = 1440
    for a in digits:
        for b in digits:
            for c in digits:
                for d in digits:
                    h = int(a + b)
                    m = int(c + d)
                    if h >= 24 or m >= 60:
                        continue
                    gap = (h * 60 + m - start + 1440) % 1440
                    if 0 < gap < best_gap:
                        best_gap = gap
                        best = a + b + ':' + c + d
    return best
