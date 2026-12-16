def solve(n: int, a: int, d: int) -> int:
    total = 0
    term = a
    for _ in range(1, n + 1):
        total += term
        term += d
    return total
