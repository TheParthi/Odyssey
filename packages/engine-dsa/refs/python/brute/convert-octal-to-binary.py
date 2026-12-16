def solve(s: str) -> str:
    value = 0
    for c in s:
        value = value * 8 + (ord(c) - 48)
    out = ''
    while value > 0:
        out = str(value % 2) + out
        value //= 2
    while len(out) < 3 * len(s):
        out = '0' + out
    return out
