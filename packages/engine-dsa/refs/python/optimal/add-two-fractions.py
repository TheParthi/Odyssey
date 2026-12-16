def solve(a: int, b: int, c: int, d: int) -> str:
    num = a * d + c * b
    den = b * d
    x, y = num, den
    while y > 0:
        x, y = y, x % y
    return f'{num // x}/{den // x}'
