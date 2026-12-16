def solve(n: int) -> str:
    if n == 1:
        return '1'
    rest = n
    digits = []
    for d in range(9, 1, -1):
        while rest % d == 0:
            rest //= d
            digits.append(str(d))
    if rest != 1:
        return '-1'
    return ''.join(reversed(digits))
