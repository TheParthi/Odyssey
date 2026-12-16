import math


def solve(a: int, b: int, op: str) -> int:
    result = 0
    if op == '+':
        result = a + b
    if op == '-':
        result = a - b
    if op == '*':
        result = a * b
    if op == '/':
        q = abs(a) // abs(b)
        result = q if (a >= 0) == (b >= 0) else -q
    if op == '%':
        result = int(math.fmod(a, b))
    return result
