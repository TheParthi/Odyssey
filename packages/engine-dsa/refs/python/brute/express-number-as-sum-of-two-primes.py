def solve(n: int) -> bool:
    def is_prime(x):
        d = 2
        while d * d <= x:
            if x % d == 0:
                return False
            d += 1
        return True

    for a in range(2, n // 2 + 1):
        if not is_prime(a):
            continue
        if is_prime(n - a):
            return True
    return False
