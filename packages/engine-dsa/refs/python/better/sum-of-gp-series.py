def solve(a: int, r: int, n: int) -> float:
    total = 0
    term = a
    for _ in range(n):
        total += term
        term *= r
    return float(total)
