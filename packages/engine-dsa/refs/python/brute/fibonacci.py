def solve(n: int) -> int:
    if n <= 1:
        return n
    return solve(n - 1) + solve(n - 2)
