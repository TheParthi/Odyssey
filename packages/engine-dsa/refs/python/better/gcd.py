def solve(n1: int, n2: int) -> int:
    a, b = n1, n2
    while a != b:
        if a > b:
            a -= b
        else:
            b -= a
    return a
