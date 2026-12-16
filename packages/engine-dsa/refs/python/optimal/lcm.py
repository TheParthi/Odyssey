def solve(n1: int, n2: int) -> int:
    a, b = n1, n2
    while b != 0:
        a, b = b, a % b
    return n1 // a * n2
