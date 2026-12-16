def solve(a: int, r: int, n: int) -> float:
    if r == 1:
        return float(a * n)
    power, base, e = 1, r, n
    while e > 0:
        if e % 2 == 1:
            power *= base
        base *= base
        e //= 2
    return float(a * (power - 1) // (r - 1))
