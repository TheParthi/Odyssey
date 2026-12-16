def solve(n: str) -> str:
    value = int(n)
    base = 2
    while base < value:
        rest = value
        while rest > 0 and rest % base == 1:
            rest //= base
        if rest == 0:
            return str(base)
        base += 1
    return ''
