def solve(a: int, b: int, c: int, d: int) -> str:
    num = a * d + c * b
    den = b * d
    g = min(num, den)
    while num % g != 0 or den % g != 0:
        g -= 1
    return f'{num // g}/{den // g}'
