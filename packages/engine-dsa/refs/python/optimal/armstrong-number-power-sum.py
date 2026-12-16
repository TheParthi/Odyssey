def solve(n: int) -> bool:
    k = len(str(n))
    total = 0
    m = n
    while m > 0:
        base, e, p = m % 10, k, 1
        while e > 0:
            if e % 2 == 1:
                p *= base
            base *= base
            e //= 2
        total += p
        m //= 10
    return total == n
