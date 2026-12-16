def solve(l: int, r: int) -> int:
    x = 0
    for v in range(l, r + 1):
        x ^= v
    return x
