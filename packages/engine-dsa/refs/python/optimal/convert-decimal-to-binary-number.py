def solve(n: int) -> str:
    if n == 0:
        return '0'
    bits = []
    x = n
    while x > 0:
        bits.append(str(x % 2))
        x //= 2
    return ''.join(reversed(bits))
