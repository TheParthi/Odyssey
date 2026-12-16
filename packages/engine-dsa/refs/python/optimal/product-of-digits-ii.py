def solve(N: int) -> int:
    def product(n):
        if n < 10:
            return n
        d = n % 10
        if d == 0:
            return 0
        return d * product(n // 10)
    return product(N)
