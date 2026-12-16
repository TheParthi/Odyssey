import re


def gcd(x: int, y: int) -> int:
    while y:
        x, y = y, x % y
    return x


def solve(expression: str) -> str:
    top, bottom = 0, 1
    for part in re.findall(r'[+-]?\d+/\d+', expression):
        a_s, b_s = part.split('/')
        a, b = int(a_s), int(b_s)
        g = gcd(bottom, b)
        common = bottom // g * b
        top = top * (common // bottom) + a * (common // b)
        bottom = common
        h = gcd(abs(top), bottom)
        top //= h
        bottom //= h
    return f"{top}/{bottom}"
