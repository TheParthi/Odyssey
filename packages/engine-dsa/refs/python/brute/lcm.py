def solve(n1: int, n2: int) -> int:
    big, small = max(n1, n2), min(n1, n2)
    m = big
    while m % small != 0:
        m += big
    return m
