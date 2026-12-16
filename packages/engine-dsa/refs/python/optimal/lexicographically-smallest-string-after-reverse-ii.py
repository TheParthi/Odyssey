def solve(s: str) -> str:
    M, B = 67108859, 131
    n = len(s)
    t = s + s[::-1]
    h = [0] * (2 * n + 1)
    pw = [1] * (2 * n + 1)
    for i in range(2 * n):
        h[i + 1] = (h[i] * B + ord(t[i])) % M
        pw[i + 1] = pw[i] * B % M

    def seg(frm, ln):
        return (h[frm + ln] - h[frm] * pw[ln]) % M

    def pre(c, ln):
        return seg(c[0], ln) if ln <= c[1] else (seg(c[0], c[1]) * pw[ln - c[1]] + seg(c[2], ln - c[1])) % M

    def at(c, x):
        return t[c[0] + x] if x < c[1] else t[c[2] + x - c[1]]

    best = (0, n, n, 0)
    for k in range(1, n + 1):
        for c in ((2 * n - k, k, k, n - k), (0, n - k, n, k)):
            if at(c, 0) > at(best, 0):
                continue
            lo, hi = 0, n
            while lo < hi:
                mid = (lo + hi + 1) >> 1
                if pre(best, mid) == pre(c, mid):
                    lo = mid
                else:
                    hi = mid - 1
            if lo == n:
                continue
            if at(c, lo) < at(best, lo):
                best = c
    return t[best[0]:best[0] + best[1]] + t[best[2]:best[2] + best[3]]
