import re


def solve(expression: str) -> str:
    parts = re.findall(r'[+-]?\d+/\d+', expression)
    top = 0
    bottom = 1
    for part in parts:
        a_text, b_text = part.split('/')
        a, b = int(a_text), int(b_text)
        top = top * b + a * bottom
        bottom = bottom * b
    x, y = abs(top), bottom
    while y != 0:
        x, y = y, x % y
    return f'{top // x}/{bottom // x}'
