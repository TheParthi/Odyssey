import math


def solve(N: str) -> str:
    t = N.strip()
    value = float(t) if t else 0.0
    ten_thousandths = math.floor(value * 10000 + 0.5)
    cents = (ten_thousandths + 50) // 100
    units = math.floor(cents / 100)
    rest = int(math.fmod(cents, 100))
    rest_s = str(rest)
    if len(rest_s) < 2:
        rest_s = rest_s.rjust(2, '0')
    printed = str(units) + '.' + rest_s
    return printed
