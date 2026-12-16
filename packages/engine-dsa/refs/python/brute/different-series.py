def solve(n: int) -> int:
    term = 1
    for i in range(2, n + 1):
        term = i + term + 1
    return term
