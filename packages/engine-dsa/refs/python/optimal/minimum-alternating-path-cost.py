def solve(m: int, n: int) -> int:
    steps = (m - 1) + (n - 1)
    if steps == 0:
        return 1
    if steps == 1:
        return 1 + m * n
    return -1
