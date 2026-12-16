def solve(n: int, a: int, d: int) -> int:
    last = a + (n - 1) * d
    return n * (a + last) // 2
