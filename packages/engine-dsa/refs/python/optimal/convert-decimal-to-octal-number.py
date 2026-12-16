def solve(n: int) -> str:
    if n == 0:
        return '0'
    digits = []
    x = n
    while x > 0:
        digits.append(str(x % 8))
        x //= 8
    return ''.join(reversed(digits))
