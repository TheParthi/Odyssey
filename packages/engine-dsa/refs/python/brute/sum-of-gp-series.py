def solve(a: int, r: int, n: int) -> float:
    total = 0
    for k in range(n):
        term = a
        for _ in range(k):
            term *= r
        total += term
    return float(total)
