import math


def solve(a: int, b: int, op: str) -> int:
    if op == '+':
        return a + b
    elif op == '-':
        return a - b
    elif op == '*':
        return a * b
    elif op == '/':
        q = abs(a) // abs(b)
        return q if (a >= 0) == (b >= 0) else -q
    else:
        return int(math.fmod(a, b))
