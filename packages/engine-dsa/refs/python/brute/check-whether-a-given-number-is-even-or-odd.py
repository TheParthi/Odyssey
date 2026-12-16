def solve(n: int) -> str:
    rest = n % 2
    if rest == 0:
        return 'even'
    return 'odd'
