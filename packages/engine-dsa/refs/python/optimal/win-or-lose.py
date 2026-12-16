def solve(n: int) -> str:
    rest, count, p = n, 0, 2
    while p * p <= rest:
        while rest % p == 0:
            rest //= p
            count += 1
        p += 1
    if rest > 1:
        count += 1
    return 'Jax' if count == 2 else 'William'
