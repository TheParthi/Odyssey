def solve(n: int) -> bool:
    total = 0
    for d in range(1, n):
        if n % d == 0:
            total += d
    return total > n
