def solve(n: int) -> bool:
    d = len(str(n)) if n > 0 else 0
    total, m = 0, n
    while m > 0:
        total += (m % 10) ** d
        m //= 10
    return total == n
