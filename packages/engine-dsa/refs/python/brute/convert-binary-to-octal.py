def solve(s: str) -> str:
    value = 0
    for c in s:
        value = value * 2 + (ord(c) - 48)
    if value == 0:
        return '0'
    out = ''
    while value > 0:
        out = str(value % 8) + out
        value //= 8
    return out
