def solve(n: int) -> int:
    p = 1
    while p * 2 <= n:
        p *= 2
    return p - 1
