def solve(n: int) -> bool:
    total = 0
    d = 1
    while d * d <= n:
        if n % d == 0:
            pair = n // d
            if d < n:
                total += d
            if pair != d and pair < n:
                total += pair
        d += 1
    return total > n
