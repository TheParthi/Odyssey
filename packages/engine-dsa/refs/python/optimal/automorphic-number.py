def solve(n: int) -> bool:
    sq, p, rest = n * n, 1, n
    while rest > 0:
        p *= 10
        rest //= 10
    return sq % p == n
