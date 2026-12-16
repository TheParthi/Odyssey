def solve(n: int) -> bool:
    # Remainder as in JS/Java: a negative odd number gives -1, so it is not "odd" here.
    return n > 0 and n % 2 == 1
