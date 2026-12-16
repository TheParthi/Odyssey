def solve(s: str) -> int:
    value = 0
    for c in s:
        value = value * 2 + (ord(c) - 48)
    return value
