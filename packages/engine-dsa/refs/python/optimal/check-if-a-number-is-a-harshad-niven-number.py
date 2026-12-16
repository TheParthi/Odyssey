def solve(n: int) -> bool:
    total, rest = 0, n
    while rest > 0:
        total += rest % 10
        rest //= 10
    return n % total == 0
