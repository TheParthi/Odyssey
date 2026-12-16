def solve(color: str) -> str:
    hexd = '0123456789abcdef'
    out = '#'
    for p in range(1, 7, 2):
        value = int(color[p:p + 2], 16)
        best_digit, best_gap = 0, 65536
        for d in range(16):
            gap = (value - d * 17) * (value - d * 17)
            if gap < best_gap:
                best_gap = gap
                best_digit = d
        out += hexd[best_digit] * 2
    return out
