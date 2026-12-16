def solve(n: int) -> int:
    best = 0
    while n > 0:
        best = max(best, n % 10)
        n //= 10
    return best
