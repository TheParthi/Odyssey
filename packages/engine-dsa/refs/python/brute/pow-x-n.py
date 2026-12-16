def solve(x: float, n: int) -> float:
    base, k = x, n
    if k < 0:
        base = 1 / base
        k = -k
    result = 1.0
    for _ in range(k):
        result *= base
    return result
