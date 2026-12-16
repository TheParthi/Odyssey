def solve(n: int) -> int:
    left, ops, d = n, 0, 2
    while left > 1:
        while left % d == 0:
            ops += d
            left //= d
        d += 1
    return ops
