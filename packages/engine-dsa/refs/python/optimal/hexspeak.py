def solve(num: str) -> str:
    m = 'OI########ABCDEF'
    n = int(num)
    out = []
    while n > 0:
        ch = m[n % 16]
        if ch == '#':
            return 'ERROR'
        out.append(ch)
        n //= 16
    return ''.join(reversed(out))
