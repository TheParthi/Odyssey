def solve(n1: int, n2: int) -> int:
    for d in range(min(n1, n2), 0, -1):
        if n1 % d == 0 and n2 % d == 0:
            return d
    return 0
