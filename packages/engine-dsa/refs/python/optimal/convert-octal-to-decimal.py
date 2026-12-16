def solve(N: str) -> int:
    value = 0
    for c in N:
        value = value * 8 + int(c)
    return value
