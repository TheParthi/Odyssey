def solve(color: str) -> str:
    hexd = '0123456789abcdef'
    out = '#'
    for p in range(1, 7, 2):
        value = int(color[p:p + 2], 16)
        d = (value + 8) // 17
        out += hexd[d] * 2
    return out
