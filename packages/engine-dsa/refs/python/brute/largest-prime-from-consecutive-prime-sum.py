def solve(n: int) -> int:
    def is_prime(m: int) -> bool:
        if m < 2:
            return False
        d = 2
        while d * d <= m:
            if m % d == 0:
                return False
            d += 1
        return True

    for m in range(n, 1, -1):
        if not is_prime(m):
            continue
        total = 0
        p = 2
        while total < m:
            if is_prime(p):
                total += p
            p += 1
        if total == m:
            return m
    return 0
